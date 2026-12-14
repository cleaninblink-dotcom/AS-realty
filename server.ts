import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

interface NotifyPropertyPayload {
  propertyId: string;
  propertyCode: string;
  slug: string;
  categoryLabel: string;
  location: string;
  areaDisplay: string;
  totalPriceDisplay: string;
  description?: string;
  ownerName: string;
  ownerMobile: string;
  imageCount: number;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.join(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  return {
    projectId: parsed.projectId,
    firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
  };
}

const firebaseConfig = loadFirebaseConfig();
const DEFAULT_ADMIN_WHATSAPP = '918767782263';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const SAFE_SLUG_REGEX = /^[a-zA-Z0-9_-]{2,160}$/;

function resolvePublicBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'https';
  const host = req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeMultilineText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function fetchFirestoreDocument(docPath: string): Promise<{
  ok: boolean;
  status: number;
  fields?: Record<string, unknown>;
}> {
  const cleanPath = docPath.replace(/^\/+/, '');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents/${cleanPath}`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    return { ok: false, status: response.status };
  }

  const json = (await response.json()) as { fields?: Record<string, unknown> };
  return { ok: true, status: response.status, fields: json.fields };
}

function readFirestoreString(fields: Record<string, unknown> | undefined, key: string): string {
  const entry = fields?.[key] as { stringValue?: string } | undefined;
  return typeof entry?.stringValue === 'string' ? entry.stringValue : '';
}

function readFirestoreBoolean(fields: Record<string, unknown> | undefined, key: string): boolean {
  const entry = fields?.[key] as { booleanValue?: boolean } | undefined;
  return entry?.booleanValue === true;
}

async function createAppServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Health & integration status check (never exposes secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    const hasToken = Boolean((process.env.WHATSAPP_ACCESS_TOKEN || '').trim());
    const hasPhoneId = Boolean((process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim());
    res.json({
      ok: true,
      whatsappConfigured: hasToken && hasPhoneId,
    });
  });

  // Public HTTPS endpoint to serve published submitted property images for WhatsApp/preview links
  app.get('/api/property-images/:propertyId/:imageIndex', async (req: Request, res: Response) => {
    try {
      const { propertyId, imageIndex } = req.params;
      if (!SAFE_ID_REGEX.test(propertyId) || !/^[0-7]$/.test(imageIndex)) {
        res.status(400).json({ error: 'Invalid property or image identifier.' });
        return;
      }

      // Only serve images for published properties (zero PII exposed)
      const parentDoc = await fetchFirestoreDocument(`submittedProperties/${propertyId}`);
      if (!parentDoc.ok || !parentDoc.fields) {
        res.status(404).json({ error: 'Property not found.' });
        return;
      }

      const isPublished = readFirestoreBoolean(parentDoc.fields, 'published');
      if (!isPublished) {
        res.status(404).json({ error: 'Property image unavailable.' });
        return;
      }

      const imageDoc = await fetchFirestoreDocument(
        `submittedProperties/${propertyId}/images/${imageIndex}`
      );
      if (!imageDoc.ok || !imageDoc.fields) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }

      const dataUrl = readFirestoreString(imageDoc.fields, 'imageData');
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(422).json({ error: 'Invalid stored image format.' });
        return;
      }

      const mimeType = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buffer);
    } catch (error) {
      console.error('Error serving property image:', error);
      res.status(500).json({ error: 'Unable to retrieve property image.' });
    }
  });

  // Official WhatsApp Business Cloud API Notification Endpoint
  app.post('/api/whatsapp/notify-property', async (req: Request, res: Response) => {
    try {
      const rawBody = req.body as Partial<NotifyPropertyPayload>;
      const propertyId = sanitizeText(rawBody.propertyId, 64);
      const propertyCode = sanitizeText(rawBody.propertyCode, 32);
      const slug = sanitizeText(rawBody.slug, 160);
      const categoryLabel = sanitizeText(rawBody.categoryLabel, 40);
      const location = sanitizeText(rawBody.location, 200);
      const areaDisplay = sanitizeText(rawBody.areaDisplay, 64);
      const totalPriceDisplay = sanitizeText(rawBody.totalPriceDisplay, 64);
      const description = sanitizeMultilineText(rawBody.description, 2000);
      const ownerName = sanitizeText(rawBody.ownerName, 120);
      const ownerMobile = sanitizeText(rawBody.ownerMobile, 20);
      const imageCount =
        typeof rawBody.imageCount === 'number' && Number.isFinite(rawBody.imageCount)
          ? Math.min(8, Math.max(1, Math.floor(rawBody.imageCount)))
          : 1;

      if (
        !SAFE_ID_REGEX.test(propertyId) ||
        !SAFE_SLUG_REGEX.test(slug) ||
        !propertyCode ||
        (categoryLabel !== 'Agriculture Land' && categoryLabel !== 'Residential Plot') ||
        location.length < 2 ||
        !areaDisplay ||
        !totalPriceDisplay ||
        ownerName.length < 2 ||
        ownerMobile.replace(/\D/g, '').length < 10
      ) {
        res.status(400).json({
          sent: false,
          configured: true,
          status: 'failed',
          error: 'Invalid or incomplete property submission details.',
        });
        return;
      }

      const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
      const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
      const recipientNumber = (
        process.env.WHATSAPP_ADMIN_NUMBER || DEFAULT_ADMIN_WHATSAPP
      ).replace(/\D/g, '');
      const templateName = (process.env.WHATSAPP_TEMPLATE_NAME || '').trim();
      const templateLang = (process.env.WHATSAPP_TEMPLATE_LANG || 'en_US').trim();

      if (!accessToken || !phoneNumberId) {
        res.status(503).json({
          sent: false,
          configured: false,
          status: 'not_configured',
          error:
            'WhatsApp Business Cloud API credentials (WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not configured on the server.',
        });
        return;
      }

      const baseUrl = resolvePublicBaseUrl(req);
      const listingUrl = `${baseUrl}/property/${encodeURIComponent(slug)}`;
      const imageLinks = Array.from({ length: imageCount }, (_, idx) => {
        return `Image ${idx + 1}: ${baseUrl}/api/property-images/${encodeURIComponent(propertyId)}/${idx}`;
      });

      const formattedMessage = [
        '*New Property Posted on Nagpur Acres*',
        '----------------------------------------',
        `*Property ID:* ${propertyCode}`,
        `*Property Type:* ${categoryLabel}`,
        `*Location:* ${location}`,
        `*Area:* ${areaDisplay}`,
        `*Total Price:* ${totalPriceDisplay}`,
        `*Description:* ${description || 'Not provided'}`,
        '',
        '*Owner Contact Details (Private):*',
        `*Owner Name:* ${ownerName}`,
        `*Mobile Number:* ${ownerMobile}`,
        '',
        '*Uploaded Images:*',
        ...imageLinks,
        '',
        `*Live Listing Link:* ${listingUrl}`,
      ].join('\n');

      const graphEndpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
        phoneNumberId
      )}/messages`;

      const graphPayload = templateName
        ? {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipientNumber,
            type: 'template',
            template: {
              name: templateName,
              language: { code: templateLang },
              components: [
                {
                  type: 'body',
                  parameters: [
                    { type: 'text', text: propertyCode },
                    { type: 'text', text: categoryLabel },
                    { type: 'text', text: location },
                    { type: 'text', text: areaDisplay },
                    { type: 'text', text: totalPriceDisplay },
                    { type: 'text', text: ownerName },
                    { type: 'text', text: ownerMobile },
                    { type: 'text', text: listingUrl },
                  ],
                },
              ],
            },
          }
        : {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipientNumber,
            type: 'text',
            text: {
              preview_url: true,
              body: formattedMessage,
            },
          };

      const metaResponse = await fetch(graphEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(graphPayload),
      });

      const metaJson = (await metaResponse.json().catch(() => ({}))) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string; code?: number };
      };

      if (!metaResponse.ok) {
        const apiError =
          metaJson.error?.message || `WhatsApp Cloud API returned HTTP ${metaResponse.status}`;
        res.status(502).json({
          sent: false,
          configured: true,
          status: 'failed',
          error: apiError,
        });
        return;
      }

      const messageId = metaJson.messages?.[0]?.id || '';
      res.json({
        sent: true,
        configured: true,
        status: 'sent',
        messageId,
        listingUrl,
      });
    } catch (error) {
      console.error('WhatsApp notification error:', error);
      res.status(500).json({
        sent: false,
        configured: true,
        status: 'failed',
        error: 'Failed to dispatch WhatsApp Business API notification.',
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Nagpur Acres server listening on http://0.0.0.0:${port}`);
  });
}

createAppServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
