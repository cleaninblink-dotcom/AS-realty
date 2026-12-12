import {
  collection,
  doc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  Property,
  FirestoreProperty,
  FirestoreLead,
  LeadStatus,
  PropertyAvailability,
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

export interface FirestorePostedProperty {
  id: string;
  category: 'residential' | 'agricultural';
  propertyType: 'Residential Plot' | 'Agricultural Land';
  location: string;
  price: string;
  priceValue: number;
  area?: string;
  acresValue?: number;
  sqft?: number;
  imageData: string;
  createdAt: string;
}

export interface CreatePostedPropertyInput {
  id?: string;
  category: 'residential' | 'agricultural';
  location: string;
  price: string;
  area?: string;
  imageData: string;
}

export function generatePostedPropertyId(): string {
  return `post_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

const POSTED_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const IMAGE_DATA_PATTERN = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MOBILE_PATTERN = /^[+]?[0-9\s-]{10,20}$/;

/**
 * Validate seller contact number before sending to owner WhatsApp (never stored on website).
 */
export function validateContactNumber(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (!cleaned) {
    return { valid: false, cleaned, error: 'Please enter your contact number.' };
  }
  if (digitsOnly.length < 10 || digitsOnly.length > 15 || !MOBILE_PATTERN.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Please enter a valid 10-digit contact number (e.g. 9876543210).',
    };
  }
  return { valid: true, cleaned };
}

/**
 * Parse human-readable Indian price strings (e.g., "₹45 Lakh", "1.25 Cr", "7500000") into INR.
 */
export function parsePriceToRupees(priceText: string): number {
  const text = priceText.toLowerCase().replace(/,/g, '').trim();
  const numMatch = text.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return 0;
  const base = parseFloat(numMatch[1]);
  if (!Number.isFinite(base) || base < 0) return 0;

  if (text.includes('crore') || /\bcr\b/.test(text) || /\d\s*cr/.test(text)) {
    return Math.round(base * 10_000_000);
  }
  if (text.includes('lakh') || text.includes('lac') || /\d\s*l\b/.test(text)) {
    return Math.round(base * 100_000);
  }
  if (text.includes('thousand') || /\d\s*k\b/.test(text)) {
    return Math.round(base * 1_000);
  }
  return Math.round(base);
}

/**
 * Parse optional area text into numeric acresValue or sqft for filter compatibility.
 */
function parseAreaNumbers(
  areaText: string | undefined,
  category: 'residential' | 'agricultural'
): { area?: string; acresValue?: number; sqft?: number } {
  const cleanArea = (areaText || '').trim().slice(0, 128);
  if (!cleanArea) return {};

  const numMatch = cleanArea.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  const val = numMatch ? parseFloat(numMatch[1]) : undefined;
  const lower = cleanArea.toLowerCase();

  if (val !== undefined && Number.isFinite(val) && val >= 0) {
    if (lower.includes('acre') || (category === 'agricultural' && !lower.includes('sq'))) {
      return { area: cleanArea, acresValue: val };
    }
    return { area: cleanArea, sqft: Math.round(val) };
  }

  return { area: cleanArea };
}

/**
 * Publish a visitor-submitted property to Firestore `/postedProperties/{propertyId}`.
 * Strictly omits seller contact number (contact number is only routed to owner's WhatsApp).
 */
export async function createPostedProperty(
  input: CreatePostedPropertyInput
): Promise<FirestorePostedProperty> {
  const cleanLocation = input.location.trim().slice(0, 256);
  if (cleanLocation.length < 2) {
    throw new Error('Please enter a valid property location.');
  }

  const rawPrice = input.price.trim().slice(0, 128);
  if (!rawPrice) {
    throw new Error('Please enter the property price.');
  }
  const formattedPrice = rawPrice.startsWith('₹') ? rawPrice : `₹${rawPrice}`;

  if (
    typeof input.imageData !== 'string' ||
    input.imageData.length < 22 ||
    input.imageData.length > 450_000 ||
    !IMAGE_DATA_PATTERN.test(input.imageData)
  ) {
    throw new Error('Please upload a valid property image (JPG, PNG, or WebP).');
  }

  const propertyId =
    input.id && POSTED_ID_PATTERN.test(input.id.trim())
      ? input.id.trim()
      : generatePostedPropertyId();
  if (!POSTED_ID_PATTERN.test(propertyId)) {
    throw new Error('Failed to generate a valid property ID.');
  }

  const isResidential = input.category === 'residential';
  const propertyType = isResidential ? 'Residential Plot' : 'Agricultural Land';
  const priceValue = parsePriceToRupees(formattedPrice);
  const areaParsed = parseAreaNumbers(input.area, input.category);

  const record: FirestorePostedProperty = {
    id: propertyId,
    category: input.category,
    propertyType,
    location: cleanLocation,
    price: formattedPrice,
    priceValue,
    ...(areaParsed.area ? { area: areaParsed.area } : {}),
    ...(areaParsed.acresValue !== undefined ? { acresValue: areaParsed.acresValue } : {}),
    ...(areaParsed.sqft !== undefined ? { sqft: areaParsed.sqft } : {}),
    imageData: input.imageData,
    createdAt: new Date().toISOString(),
  };

  const path = `postedProperties/${propertyId}`;
  try {
    await setDoc(doc(db, 'postedProperties', propertyId), record);
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export const REMOVED_POSTED_PROPERTY_IDS = new Set<string>(['post_1797098584296_zhx9p']);

/**
 * Permanently delete a visitor-posted property from Firestore (requires verified admin sign-in).
 */
export async function deletePostedProperty(propertyId: string): Promise<void> {
  const path = `postedProperties/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'postedProperties', propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Subscribe in real time to all visitor-posted properties so they appear immediately on the site.
 */
export function subscribePostedProperties(
  onUpdate: (items: FirestorePostedProperty[]) => void,
  onError?: (error: Error) => void
): () => void {
  const path = 'postedProperties';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const results: FirestorePostedProperty[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as FirestorePostedProperty;
        if (!REMOVED_POSTED_PROPERTY_IDS.has(data.id) && !REMOVED_POSTED_PROPERTY_IDS.has(docSnap.id)) {
          results.push(data);
        }
      });
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(results);
    },
    (error) => {
      console.error('Subscription error on postedProperties:', error);
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // logged
      }
    }
  );
}

/**
 * Map a FirestorePostedProperty document to the existing Property card model.
 * Notice: No seller contact number is ever included or shown on the public website.
 */
export function mapPostedPropertyToProperty(
  docData: FirestorePostedProperty,
  index: number
): Property {
  const isRes = docData.category === 'residential';
  const areaText = docData.area || 'Details on Request';
  const displayNumber = `U${String(index + 1).padStart(2, '0')}`;

  return {
    id: docData.id,
    propertyNumber: displayNumber,
    category: docData.category,
    name: `${docData.propertyType} — ${docData.location}`,
    title: `${docData.propertyType} in ${docData.location}`,
    subtitle: `Newly listed ${docData.propertyType.toLowerCase()} in ${docData.location}`,
    status: 'Available',
    ratePerAcre: docData.price,
    totalLand: areaText,
    acresValue: docData.acresValue,
    areaDisplay: areaText,
    totalPrice: docData.price,
    totalPriceShort: docData.price,
    location: docData.location,
    type: docData.propertyType,
    specialFeature: 'Owner Listed',
    price: docData.price,
    price_value: docData.priceValue,
    imageUrl: docData.imageData,
    heroImage: docData.imageData,
    gallery: [docData.imageData],
    features: [
      `Property Type: ${docData.propertyType}`,
      `Location: ${docData.location}`,
      `Asking Price: ${docData.price}`,
      ...(docData.area ? [`Area / Size: ${docData.area}`] : []),
      'Enquire via Nagpur Acres Advisory Desk',
    ],
    sqft: docData.sqft,
    description: `${docData.propertyType} located at ${docData.location}, listed at ${docData.price}${docData.area ? ` (${docData.area})` : ''}. Connect with Nagpur Acres for site inspection and owner coordination.`,
    isFeatured: false,
    bhk: areaText,
    city: 'Nagpur',
  };
}

export function isValidHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface SubmitLeadInput {
  customerName: string;
  mobileNumber: string;
  email?: string;
  propertyId?: string | number;
  propertyName: string;
  message?: string;
  source?: string;
  honeypot?: string;
}

export async function submitCustomerLead(input: SubmitLeadInput): Promise<FirestoreLead> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('Invalid submission.');
  }
  const cleanName = input.customerName.trim().slice(0, 128);
  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  const phoneCheck = validateContactNumber(input.mobileNumber);
  if (!phoneCheck.valid) {
    throw new Error(phoneCheck.error || 'Please enter a valid mobile number.');
  }

  const leadId = `lead_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const record: FirestoreLead = {
    id: leadId,
    customerName: cleanName,
    mobileNumber: phoneCheck.cleaned,
    ...(input.email?.trim() ? { email: input.email.trim().slice(0, 256) } : {}),
    ...(input.propertyId !== undefined ? { propertyId: String(input.propertyId) } : {}),
    propertyName: input.propertyName.trim().slice(0, 256),
    ...(input.message?.trim() ? { message: input.message.trim().slice(0, 1000) } : {}),
    enquiryDate: new Date().toISOString(),
    status: 'New',
    ...(input.source ? { source: input.source } : {}),
  };

  try {
    await setDoc(doc(db, 'leads', leadId), record);
  } catch {
    // Allow WhatsApp inquiry flow to complete even if leads collection rules are restricted
  }
  return record;
}

export function subscribeAllPropertiesAdmin(
  onUpdate: (items: FirestoreProperty[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(db, 'properties'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const results: FirestoreProperty[] = [];
      snapshot.forEach((docSnap) => {
        results.push(docSnap.data() as FirestoreProperty);
      });
      onUpdate(results);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeAllLeadsAdmin(
  onUpdate: (items: FirestoreLead[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(db, 'leads'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const results: FirestoreLead[] = [];
      snapshot.forEach((docSnap) => {
        results.push(docSnap.data() as FirestoreLead);
      });
      onUpdate(results);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function upsertFirestoreProperty(
  input: Omit<FirestoreProperty, 'createdAt' | 'updatedAt'>,
  existingCreatedAt?: string
): Promise<FirestoreProperty> {
  const now = new Date().toISOString();
  const id = input.id || `prop_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const record: FirestoreProperty = {
    ...input,
    id,
    createdAt: existingCreatedAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'properties', id), record);
  return record;
}

export async function updateFirestorePropertyQuick(
  propertyId: string,
  updates: Partial<{ featured: boolean; availability: PropertyAvailability }>
): Promise<void> {
  await updateDoc(doc(db, 'properties', propertyId), {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteFirestoreProperty(propertyId: string): Promise<void> {
  await deleteDoc(doc(db, 'properties', propertyId));
}

export async function importDefaultPropertiesToFirestore(
  defaults: Property[]
): Promise<{ imported: number; skipped: number }> {
  const existing = await getDocs(query(collection(db, 'properties'), limit(100)));
  const existingIds = new Set<string>();
  existing.forEach((d) => existingIds.add(d.id));

  let imported = 0;
  let skipped = 0;
  const now = new Date().toISOString();

  for (const prop of defaults) {
    const id = String(prop.id);
    if (existingIds.has(id)) {
      skipped += 1;
      continue;
    }
    const record: FirestoreProperty = {
      id,
      propertyNumber: prop.propertyNumber,
      title: prop.title,
      name: prop.name,
      subtitle: prop.subtitle,
      propertyType: prop.propertyType || (prop.category === 'residential' ? 'Plot' : 'Agricultural Land'),
      category: prop.category === 'residential' ? 'residential' : 'agricultural',
      type: prop.type,
      price: prop.price,
      ratePerAcre: prop.ratePerAcre,
      totalPrice: prop.totalPrice,
      totalPriceShort: prop.totalPriceShort,
      priceValue: prop.price_value,
      location: prop.location,
      description: prop.description,
      area: prop.areaDisplay || prop.totalLand,
      acresValue: prop.acresValue,
      sqft: prop.sqft,
      featured: Boolean(prop.isFeatured),
      availability: prop.status === 'Sold' ? 'Sold Out' : prop.status,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'properties', id), record);
    imported += 1;
  }

  return { imported, skipped };
}

export async function updateFirestoreLeadStatus(
  leadId: string,
  status: LeadStatus
): Promise<void> {
  await updateDoc(doc(db, 'leads', leadId), {
    status,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteFirestoreLead(leadId: string): Promise<void> {
  await deleteDoc(doc(db, 'leads', leadId));
}

