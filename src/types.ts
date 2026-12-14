export interface Property {
  id: number | string;
  propertyNumber: string; // '01', '02', ... or 'NA-AG-1042'
  propertyCode?: string;
  slug?: string;
  isUserSubmitted?: boolean;
  category?: 'residential' | 'agricultural';
  name: string;
  title: string;
  subtitle?: string;
  status: 'Available' | 'Urgent Sale' | 'Under Discussion' | 'Sold' | 'Sold Out';
  ratePerAcre: string;
  rateValue?: number;
  totalLand: string;
  acresValue?: number;
  areaDisplay: string;
  totalPrice: string;
  totalPriceShort: string;
  location: string;
  distanceKm?: number;
  zeroMileDistance?: string;
  roadAccess?: string;
  waterSource?: string;
  facing?: string;
  dimensions?: string;
  suitableFor?: string;
  type: string;
  specialFeature?: string;
  price: string;
  price_value: number;
  imageUrl: string;
  heroImage: string;
  gallery?: string[];
  features?: string[];
  amenities?: string[];
  sqft?: number;
  bathrooms?: number;
  reraId?: string;
  possession?: string;
  description?: string;
  isFeatured?: boolean;
  bhk: string;
  locality?: string;
  city?: string;
  createdAt?: string;
}

export interface FilterState {
  priceRange: string;
  feature: string;
  distance: string;
  searchQuery: string;
}

export interface BookingFormData {
  fullName: string;
  phone: string;
  propertyName: string;
  date: string;
  timeSlot: string;
  visitType: 'Private Site Visit' | 'Virtual Video Walkthrough' | 'Office Consultation';
  notes?: string;
}

export type SubmittedPropertyType = 'agricultural' | 'residential';
export type SubmittedPropertyStatus =
  | 'Available'
  | 'Urgent Sale'
  | 'Under Discussion'
  | 'Sold Out';

export interface SubmittedPropertyRecord {
  id: string;
  propertyCode: string;
  slug: string;
  propertyType: SubmittedPropertyType;
  categoryLabel: 'Agriculture Land' | 'Residential Plot';
  location: string;
  areaValue: number;
  areaUnit: 'Acres' | 'Sq. Ft.';
  areaDisplay: string;
  totalPriceValue: number;
  totalPriceDisplay: string;
  description?: string;
  thumbnailData: string;
  imageCount: number;
  published: boolean;
  status: SubmittedPropertyStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface SubmittedPropertyImageRecord {
  id: string;
  propertyId: string;
  index: number;
  imageData: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  createdAt: string;
}

export interface SubmittedPropertyOwnerRecord {
  id: string;
  propertyId: string;
  propertyCode: string;
  ownerName: string;
  ownerMobile: string;
  whatsappStatus: 'pending' | 'sent' | 'user_whatsapp' | 'not_configured' | 'failed';
  whatsappMessageId?: string;
  whatsappError?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WhatsAppNotificationResult {
  sent: boolean;
  configured: boolean;
  status: 'sent' | 'user_whatsapp' | 'not_configured' | 'failed';
  messageId?: string;
  error?: string;
  listingUrl?: string;
  whatsappUrl?: string;
}

export interface PreparedPropertyImage {
  id: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  imageData: string;
  thumbnailData: string;
}

export interface PostPropertyFormInput {
  propertyType: SubmittedPropertyType;
  images: PreparedPropertyImage[];
  location: string;
  areaValue: number;
  totalPriceValue: number;
  description?: string;
  ownerName: string;
  ownerMobile: string;
}
