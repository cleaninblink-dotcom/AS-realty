import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  Property,
  PostPropertyFormInput,
  SubmittedPropertyRecord,
  SubmittedPropertyImageRecord,
  SubmittedPropertyOwnerRecord,
  SubmittedPropertyStatus,
  WhatsAppNotificationResult,
} from '../types';

export interface FirestoreBookVisit {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email?: string;
  propertyName: string;
  visitDate: string;
  visitTime: string;
  visitType?: string;
  notes?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
}

export interface CreateVisitInput {
  userId: string;
  fullName: string;
  phone: string;
  email?: string;
  propertyName: string;
  visitDate: string;
  visitTime: string;
  visitType?: string;
  notes?: string;
}

export interface FirestoreFavorite {
  id: string;
  userId: string;
  propertyName: string;
  propertyPrice?: string;
  propertyLocation?: string;
  propertyImage?: string;
  savedAt: string;
}

/**
 * Creates a new luxury property site visit booking in Firestore
 */
export async function createFirestoreBookVisit(input: CreateVisitInput): Promise<FirestoreBookVisit> {
  const visitId = `bv_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const now = new Date().toISOString();

  const record: FirestoreBookVisit = {
    id: visitId,
    userId: input.userId,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    ...(input.email?.trim() ? { email: input.email.trim() } : {}),
    propertyName: input.propertyName.trim(),
    visitDate: input.visitDate,
    visitTime: input.visitTime,
    ...(input.visitType ? { visitType: input.visitType } : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
    status: 'pending',
    createdAt: now,
  };

  const path = `bookVisits/${visitId}`;
  try {
    await setDoc(doc(db, 'bookVisits', visitId), record);
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Cancel a site visit booking (as client owner or admin)
 */
export async function cancelFirestoreBookVisit(visitId: string): Promise<void> {
  const path = `bookVisits/${visitId}`;
  try {
    await updateDoc(doc(db, 'bookVisits', visitId), {
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Update visit booking status (reserved for admin)
 */
export async function updateFirestoreVisitStatus(
  visitId: string,
  newStatus: 'pending' | 'confirmed' | 'completed' | 'cancelled'
): Promise<void> {
  const path = `bookVisits/${visitId}`;
  try {
    await updateDoc(doc(db, 'bookVisits', visitId), {
      status: newStatus,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Real-time subscription to bookings for a specific user
 */
export function subscribeUserBookVisits(
  userId: string,
  onUpdate: (visits: FirestoreBookVisit[]) => void,
  onError?: (error: Error) => void
): () => void {
  const visitsCollection = collection(db, 'bookVisits');
  // Client query MUST include where("userId", "==", userId) to comply with Firestore rule
  const q = query(visitsCollection, where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const results: FirestoreBookVisit[] = [];
      snapshot.forEach((docSnap) => {
        results.push(docSnap.data() as FirestoreBookVisit);
      });
      // Sort in-memory by createdAt descending
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(results);
    },
    (error) => {
      console.error('Subscription error on bookVisits:', error);
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, 'bookVisits');
      } catch {
        // logged
      }
    }
  );
}

/**
 * Real-time subscription to all bookings (for Admin)
 */
export function subscribeAllBookVisits(
  onUpdate: (visits: FirestoreBookVisit[]) => void,
  onError?: (error: Error) => void
): () => void {
  const visitsCollection = collection(db, 'bookVisits');

  return onSnapshot(
    visitsCollection,
    (snapshot) => {
      const results: FirestoreBookVisit[] = [];
      snapshot.forEach((docSnap) => {
        results.push(docSnap.data() as FirestoreBookVisit);
      });
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(results);
    },
    (error) => {
      console.error('Admin subscription error on bookVisits:', error);
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, 'bookVisits');
      } catch {
        // logged
      }
    }
  );
}

/**
 * Toggle favorite property for user in Firestore
 */
export async function toggleFirestoreFavorite(
  userId: string,
  property: Property,
  isCurrentlyFavorite: boolean
): Promise<boolean> {
  const propertyId = String(property.id);
  const path = `users/${userId}/favorites/${propertyId}`;

  if (isCurrentlyFavorite) {
    try {
      await deleteDoc(doc(db, 'users', userId, 'favorites', propertyId));
      return false;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  } else {
    const favoriteData: FirestoreFavorite = {
      id: propertyId,
      userId,
      propertyName: property.name || property.title,
      propertyPrice: property.price,
      propertyLocation: property.location,
      propertyImage: property.imageUrl || property.heroImage,
      savedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'users', userId, 'favorites', propertyId), favoriteData);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

/**
 * Real-time subscription to user's saved favorites
 */
export function subscribeUserFavorites(
  userId: string,
  onUpdate: (favorites: Record<string, FirestoreFavorite>) => void,
  onError?: (error: Error) => void
): () => void {
  const path = `users/${userId}/favorites`;
  const favCollection = collection(db, 'users', userId, 'favorites');

  return onSnapshot(
    favCollection,
    (snapshot) => {
      const map: Record<string, FirestoreFavorite> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as FirestoreFavorite;
        map[data.id] = data;
      });
      onUpdate(map);
    },
    (error) => {
      console.error('Subscription error on favorites:', error);
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // logged
      }
    }
  );
}

export interface SubmittedPropertyResult {
  record: SubmittedPropertyRecord;
  property: Property;
  listingUrl: string;
  whatsappUrl: string;
  whatsappResult: WhatsAppNotificationResult;
}

export function formatIndianCurrency(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0';
  if (amount >= 10000000) {
    const cr = (amount / 10000000).toFixed(2).replace(/\.?0+$/, '');
    return `₹${cr} Crore`;
  }
  if (amount >= 100000) {
    const lakh = (amount / 100000).toFixed(2).replace(/\.?0+$/, '');
    return `₹${lakh} Lakh`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatShortIndianCurrency(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0';
  if (amount >= 10000000) {
    const cr = (amount / 10000000).toFixed(2).replace(/\.?0+$/, '');
    return `₹${cr} Cr`;
  }
  if (amount >= 100000) {
    const lakh = (amount / 100000).toFixed(2).replace(/\.?0+$/, '');
    return `₹${lakh} L`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatAreaWithUnit(
  areaValue: number,
  propertyType: 'agricultural' | 'residential'
): { areaUnit: 'Acres' | 'Sq. Ft.'; areaDisplay: string } {
  if (propertyType === 'agricultural') {
    const formatted = Number.isInteger(areaValue)
      ? String(areaValue)
      : areaValue.toFixed(2).replace(/\.?0+$/, '');
    return {
      areaUnit: 'Acres',
      areaDisplay: `${formatted} Acres`,
    };
  }
  return {
    areaUnit: 'Sq. Ft.',
    areaDisplay: `${Math.round(areaValue).toLocaleString('en-IN')} Sq. Ft.`,
  };
}

export function validateIndianMobile(rawInput: string): string | null {
  const digits = rawInput.replace(/\D/g, '');
  let core = digits;
  if (core.length === 12 && core.startsWith('91')) {
    core = core.slice(2);
  } else if (core.length === 11 && core.startsWith('0')) {
    core = core.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(core)) {
    return null;
  }
  return `+91 ${core.slice(0, 5)} ${core.slice(5)}`;
}

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function getStaticPropertySlug(property: Property): string {
  if (property.slug) return property.slug;
  const prefix = slugifyText(property.propertyNumber || String(property.id));
  const titlePart = slugifyText(property.name || property.title || 'property');
  return `${prefix}-${titlePart}`;
}

export function buildPropertyListingUrl(slug: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/property/${encodeURIComponent(slug)}`;
  }
  return `/property/${encodeURIComponent(slug)}`;
}

export function buildOwnerSubmissionWhatsAppUrl(params: {
  ownerName: string;
  ownerMobile: string;
  propertyCode: string;
  categoryLabel: string;
  location: string;
  areaDisplay: string;
  totalPriceDisplay: string;
  description?: string;
  listingUrl: string;
}): string {
  const lines = [
    '*New Property Posted on Nagpur Acres*',
    '--------------------------------',
    `*Owner Name:* ${params.ownerName}`,
    `*Owner Mobile:* ${params.ownerMobile}`,
    `*Property ID:* ${params.propertyCode}`,
    `*Type:* ${params.categoryLabel}`,
    `*Location:* ${params.location}`,
    `*Area:* ${params.areaDisplay}`,
    `*Total Price:* ${params.totalPriceDisplay}`,
    params.description?.trim() ? `*Details:* ${params.description.trim()}` : null,
    `*Property Link:* ${params.listingUrl}`,
  ].filter(Boolean);

  return `https://wa.me/918767782263?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function submittedPropertyToPropertyCard(
  record: SubmittedPropertyRecord,
  galleryImages?: string[]
): Property {
  const isRes = record.propertyType === 'residential';
  const primaryAreaShort = record.location.split(',')[0].trim() || record.location;
  const perUnitValue =
    record.areaValue > 0 ? Math.round(record.totalPriceValue / record.areaValue) : 0;
  const ratePerUnitLabel = isRes
    ? `${formatShortIndianCurrency(perUnitValue)} / Sq. Ft.`
    : `${formatShortIndianCurrency(perUnitValue)} / Acre`;

  const resolvedGallery =
    galleryImages && galleryImages.length > 0 ? galleryImages : [record.thumbnailData];

  return {
    id: record.id,
    propertyNumber: record.propertyCode,
    propertyCode: record.propertyCode,
    slug: record.slug,
    isUserSubmitted: true,
    category: record.propertyType,
    name: `${record.categoryLabel} — ${primaryAreaShort}`,
    title: `${record.categoryLabel} in ${record.location}`,
    subtitle:
      record.description?.trim() ||
      `Direct owner-posted ${record.categoryLabel.toLowerCase()} in ${record.location} (${record.areaDisplay}).`,
    status: record.status,
    ratePerAcre: ratePerUnitLabel,
    rateValue: perUnitValue,
    totalLand: record.areaDisplay,
    acresValue: isRes ? undefined : record.areaValue,
    sqft: isRes ? Math.round(record.areaValue) : Math.round(record.areaValue * 43560),
    areaDisplay: record.areaDisplay,
    totalPrice: record.totalPriceDisplay,
    totalPriceShort: formatShortIndianCurrency(record.totalPriceValue),
    location: record.location,
    type: record.categoryLabel,
    specialFeature: `ID: ${record.propertyCode}`,
    price: record.totalPriceDisplay,
    price_value: record.totalPriceValue,
    imageUrl: resolvedGallery[0] || record.thumbnailData,
    heroImage: resolvedGallery[0] || record.thumbnailData,
    gallery: resolvedGallery,
    description:
      record.description?.trim() ||
      `${record.categoryLabel} available at ${record.location}. Total area: ${record.areaDisplay}. Total price: ${record.totalPriceDisplay}.`,
    features: [
      `Property ID: ${record.propertyCode}`,
      `Category: ${record.categoryLabel}`,
      `Area: ${record.areaDisplay}`,
      `Total Price: ${record.totalPriceDisplay}`,
    ],
    bhk: record.areaDisplay,
    createdAt: record.createdAt,
  };
}

/**
 * Publishes a submitted property to Firestore (public non-PII listing + images),
 * stores owner contact information in a strictly admin-only collection,
 * prepares the direct user WhatsApp message link to +91 8767782263 with owner
 * name, mobile number, and property listing URL, and also dispatches optional
 * server WhatsApp Business Cloud API notification if configured.
 */
export async function submitPublicProperty(
  input: PostPropertyFormInput
): Promise<SubmittedPropertyResult> {
  const now = new Date().toISOString();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const uniqueStamp = Date.now().toString(36);
  const prefix = input.propertyType === 'agricultural' ? 'NA-AG' : 'NA-PL';
  const propertyCode = `${prefix}-${randomSuffix}`;
  const propertyId = `prop_${uniqueStamp}_${randomSuffix}`;
  const categoryLabel: 'Agriculture Land' | 'Residential Plot' =
    input.propertyType === 'agricultural' ? 'Agriculture Land' : 'Residential Plot';

  const { areaUnit, areaDisplay } = formatAreaWithUnit(input.areaValue, input.propertyType);
  const totalPriceDisplay = formatIndianCurrency(input.totalPriceValue);

  const locationSlug = slugifyText(input.location) || 'nagpur';
  const catSlug = input.propertyType === 'agricultural' ? 'agriculture-land' : 'residential-plot';
  const slug = `${catSlug}-${locationSlug}-${propertyCode.toLowerCase()}-${uniqueStamp.slice(-4)}`;

  const coverImage = input.images[0];
  const publicRecord: SubmittedPropertyRecord = {
    id: propertyId,
    propertyCode,
    slug,
    propertyType: input.propertyType,
    categoryLabel,
    location: input.location.trim().slice(0, 200),
    areaValue: Number(input.areaValue),
    areaUnit,
    areaDisplay,
    totalPriceValue: Number(input.totalPriceValue),
    totalPriceDisplay,
    ...(input.description?.trim()
      ? { description: input.description.trim().slice(0, 2000) }
      : {}),
    thumbnailData: coverImage.thumbnailData,
    imageCount: input.images.length,
    published: true,
    status: 'Available',
    createdAt: now,
  };

  try {
    // 1. Save public non-PII listing document first (auto-published)
    await setDoc(doc(db, 'submittedProperties', propertyId), publicRecord);

    // 2. Save uploaded images into subcollection (parent exists)
    const batch = writeBatch(db);
    input.images.forEach((img, idx) => {
      const imageDoc: SubmittedPropertyImageRecord = {
        id: String(idx),
        propertyId,
        index: idx,
        imageData: img.imageData,
        mimeType: img.mimeType,
        createdAt: now,
      };
      batch.set(doc(db, 'submittedProperties', propertyId, 'images', String(idx)), imageDoc);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `submittedProperties/${propertyId}`);
  }

  const listingUrl = buildPropertyListingUrl(slug);
  const whatsappUrl = buildOwnerSubmissionWhatsAppUrl({
    ownerName: input.ownerName.trim(),
    ownerMobile: input.ownerMobile.trim(),
    propertyCode,
    categoryLabel,
    location: publicRecord.location,
    areaDisplay: publicRecord.areaDisplay,
    totalPriceDisplay: publicRecord.totalPriceDisplay,
    description: publicRecord.description,
    listingUrl,
  });

  // 3. Optional backend Cloud API notification (silent if unconfigured; user WhatsApp handles direct send)
  let whatsappResult: WhatsAppNotificationResult = {
    sent: false,
    configured: false,
    status: 'user_whatsapp',
    listingUrl,
    whatsappUrl,
  };

  try {
    const response = await fetch('/api/whatsapp/notify-property', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        propertyId,
        propertyCode,
        slug,
        categoryLabel,
        location: publicRecord.location,
        areaDisplay: publicRecord.areaDisplay,
        totalPriceDisplay: publicRecord.totalPriceDisplay,
        description: publicRecord.description || '',
        ownerName: input.ownerName.trim(),
        ownerMobile: input.ownerMobile.trim(),
        imageCount: input.images.length,
      }),
    });
    const payload = (await response.json().catch(() => null)) as WhatsAppNotificationResult | null;
    if (payload && payload.sent) {
      whatsappResult = {
        sent: true,
        configured: true,
        status: 'sent',
        messageId: payload.messageId,
        listingUrl: payload.listingUrl || listingUrl,
        whatsappUrl,
      };
    }
  } catch {
    // Non-blocking: user WhatsApp link remains ready
  }

  // 4. Store owner contact information strictly in admin-only collection
  const ownerRecord: SubmittedPropertyOwnerRecord = {
    id: propertyId,
    propertyId,
    propertyCode,
    ownerName: input.ownerName.trim().slice(0, 120),
    ownerMobile: input.ownerMobile.trim().slice(0, 20),
    whatsappStatus: whatsappResult.sent ? 'sent' : 'user_whatsapp',
    ...(whatsappResult.messageId ? { whatsappMessageId: whatsappResult.messageId.slice(0, 128) } : {}),
    createdAt: now,
  };

  try {
    await setDoc(doc(db, 'submittedPropertyOwners', propertyId), ownerRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `submittedPropertyOwners/${propertyId}`);
  }

  return {
    record: publicRecord,
    property: submittedPropertyToPropertyCard(
      publicRecord,
      input.images.map((i) => i.imageData)
    ),
    listingUrl,
    whatsappUrl,
    whatsappResult,
  };
}

/**
 * Public real-time subscription to published submitted properties (zero PII)
 */
export function subscribePublishedSubmittedProperties(
  onUpdate: (records: SubmittedPropertyRecord[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(db, 'submittedProperties'),
    where('published', '==', true),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SubmittedPropertyRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as SubmittedPropertyRecord);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(items);
    },
    (error) => {
      console.error('Error subscribing to published submittedProperties:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Fetches full-resolution compressed images for a submitted property
 */
export async function fetchSubmittedPropertyImages(propertyId: string): Promise<string[]> {
  try {
    const q = query(
      collection(db, 'submittedProperties', propertyId, 'images'),
      limit(10)
    );
    const snapshot = await getDocs(q);
    const rows: SubmittedPropertyImageRecord[] = [];
    snapshot.forEach((docSnap) => {
      rows.push(docSnap.data() as SubmittedPropertyImageRecord);
    });
    rows.sort((a, b) => a.index - b.index);
    return rows.map((r) => r.imageData).filter(Boolean);
  } catch (error) {
    console.error('Error fetching property images:', error);
    return [];
  }
}

/**
 * Fetches a single published submitted property by its SEO slug
 */
export async function fetchPublishedPropertyBySlug(slug: string): Promise<Property | null> {
  try {
    const q = query(
      collection(db, 'submittedProperties'),
      where('published', '==', true),
      where('slug', '==', slug),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const record = snapshot.docs[0].data() as SubmittedPropertyRecord;
    const images = await fetchSubmittedPropertyImages(record.id);
    return submittedPropertyToPropertyCard(record, images);
  } catch (error) {
    console.error('Error fetching property by slug:', error);
    return null;
  }
}

/**
 * Admin subscription: all submitted properties (published + unpublished)
 */
export function subscribeAdminSubmittedProperties(
  onUpdate: (records: SubmittedPropertyRecord[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(db, 'submittedProperties'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SubmittedPropertyRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as SubmittedPropertyRecord);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(items);
    },
    (error) => {
      console.error('Admin submittedProperties error:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Admin subscription: strictly private owner PII records
 */
export function subscribeAdminSubmittedOwners(
  onUpdate: (ownersMap: Record<string, SubmittedPropertyOwnerRecord>) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(db, 'submittedPropertyOwners'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, SubmittedPropertyOwnerRecord> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as SubmittedPropertyOwnerRecord;
        map[data.propertyId] = data;
      });
      onUpdate(map);
    },
    (error) => {
      console.error('Admin submittedPropertyOwners error:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Admin edit: updates editable property fields while preserving invariant ID/timestamps
 */
export async function updateAdminSubmittedProperty(
  propertyId: string,
  updates: {
    location: string;
    areaValue: number;
    totalPriceValue: number;
    description?: string;
    status: SubmittedPropertyStatus;
    published: boolean;
  }
): Promise<void> {
  const docRef = doc(db, 'submittedProperties', propertyId);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      throw new Error('Property record not found.');
    }
    const existing = snap.data() as SubmittedPropertyRecord;
    const { areaUnit, areaDisplay } = formatAreaWithUnit(updates.areaValue, existing.propertyType);
    const totalPriceDisplay = formatIndianCurrency(updates.totalPriceValue);

    const nextDoc: SubmittedPropertyRecord = {
      ...existing,
      location: updates.location.trim().slice(0, 200),
      areaValue: Number(updates.areaValue),
      areaUnit,
      areaDisplay,
      totalPriceValue: Number(updates.totalPriceValue),
      totalPriceDisplay,
      status: updates.status,
      published: updates.published,
      updatedAt: new Date().toISOString(),
    };
    if (updates.description?.trim()) {
      nextDoc.description = updates.description.trim().slice(0, 2000);
    } else {
      delete nextDoc.description;
    }

    await setDoc(docRef, nextDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submittedProperties/${propertyId}`);
  }
}

export async function toggleAdminPropertyPublished(
  propertyId: string,
  published: boolean
): Promise<void> {
  const docRef = doc(db, 'submittedProperties', propertyId);
  try {
    await updateDoc(docRef, {
      published,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submittedProperties/${propertyId}`);
  }
}

export async function deleteAdminSubmittedProperty(propertyId: string): Promise<void> {
  try {
    const imagesSnap = await getDocs(
      query(collection(db, 'submittedProperties', propertyId, 'images'), limit(10))
    );
    const batch = writeBatch(db);
    imagesSnap.forEach((imgDoc) => {
      batch.delete(imgDoc.ref);
    });
    batch.delete(doc(db, 'submittedPropertyOwners', propertyId));
    batch.delete(doc(db, 'submittedProperties', propertyId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `submittedProperties/${propertyId}`);
  }
}

export interface SubmitCustomerLeadInput {
  customerName: string;
  mobileNumber: string;
  email?: string;
  propertyId?: string | number;
  propertyName: string;
  message: string;
  source: string;
  honeypot?: string;
}

export async function submitCustomerLead(input: SubmitCustomerLeadInput): Promise<void> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return;
  }

  const cleanName = input.customerName.trim().slice(0, 120);
  const cleanPhone = input.mobileNumber.trim().slice(0, 32);
  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (cleanPhone.replace(/\D/g, '').length < 8) {
    throw new Error('Please enter a valid contact phone number.');
  }

  const leadId = `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    id: leadId,
    customerName: cleanName,
    mobileNumber: cleanPhone,
    ...(input.email?.trim() ? { email: input.email.trim().slice(0, 256) } : {}),
    ...(input.propertyId !== undefined && String(input.propertyId).trim()
      ? { propertyId: String(input.propertyId).trim().slice(0, 64) }
      : {}),
    propertyName: (input.propertyName || 'General Inquiry').trim().slice(0, 256),
    message: (input.message || 'Callback requested').trim().slice(0, 1000),
    source: (input.source || 'Website').trim().slice(0, 64),
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'customerLeads', leadId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `customerLeads/${leadId}`);
  }
}


