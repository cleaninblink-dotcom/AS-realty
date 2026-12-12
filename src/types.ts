export type PropertyCategoryType =
  | 'Flat'
  | 'Duplex'
  | 'Plot'
  | 'Agricultural Land'
  | 'Commercial';

export type PropertyAvailability =
  | 'Available'
  | 'Urgent Sale'
  | 'Under Discussion'
  | 'Sold Out'
  | 'Hidden';

export type LeadStatus = 'New' | 'Contacted' | 'Converted' | 'Closed';

export interface Property {
  id: number | string;
  propertyNumber: string; // '01', '02', '03', '04', '05', '06', '07'
  category?: 'residential' | 'agricultural';
  propertyType?: PropertyCategoryType;
  name: string; // 'Property 01', etc.
  title: string; // alias for name
  subtitle?: string;
  status: 'Available' | 'Urgent Sale' | 'Under Discussion' | 'Sold' | 'Sold Out' | 'Hidden';
  ratePerAcre: string; // e.g. '₹25 L / Acre', '₹22 L / Acre', etc.
  rateValue?: number;
  totalLand: string; // '70 Acres', '6.60 Acres', etc.
  acresValue?: number;
  areaDisplay: string; // '70 Acres', '6.60 Acres', etc.
  totalPrice: string; // e.g. '₹17.50 Crore'
  totalPriceShort: string; // '₹17.50 Cr'
  location: string; // e.g. 'Juna Pani', '35 km from Zero Mile'
  googleMapsUrl?: string;
  distanceKm?: number;
  zeroMileDistance?: string; // '35 km', '58 km', etc.
  roadAccess?: string; // 'Tar road touch', 'Cement road touch', 'Highway touch', '6.5 metres', etc.
  waterSource?: string; // 'Yes' | 'No' | 'Nearby'
  facing?: string; // e.g. 'North'
  dimensions?: string; // e.g. 'Approximately 50 × 72 ft.'
  suitableFor?: string; // e.g. 'Independent bungalow'
  type: string; // 'Agricultural Land', 'Residential Plot', etc.
  specialFeature?: string;
  price: string;
  price_value: number; // numeric value in Rupees for sorting
  imageUrl: string;
  heroImage: string; // alias for imageUrl
  gallery?: string[];
  features?: string[];
  amenities?: string[];
  sqft?: number;
  bedrooms?: number;
  bathrooms?: number;
  reraId?: string;
  possession?: string;
  description?: string;
  isFeatured?: boolean;
  bhk: string; // e.g. '5 Acres', '6.67 Acres', etc.
  locality?: string;
  city?: string;
  createdAt?: string;
  updatedAt?: string;
  isFromFirestore?: boolean;
}

export interface FirestoreProperty {
  id: string;
  propertyNumber?: string;
  title: string;
  name?: string;
  subtitle?: string;
  propertyType: PropertyCategoryType;
  category: 'agricultural' | 'residential';
  type?: string;
  price: string;
  ratePerAcre?: string;
  totalPrice?: string;
  totalPriceShort?: string;
  priceValue: number;
  location: string;
  googleMapsUrl?: string;
  description?: string;
  area: string;
  acresValue?: number;
  sqft?: number;
  bedrooms?: number;
  bathrooms?: number;
  roadAccess?: string;
  waterSource?: string;
  distanceKm?: number;
  zeroMileDistance?: string;
  facing?: string;
  dimensions?: string;
  suitableFor?: string;
  specialFeature?: string;
  features?: string[];
  images?: string[];
  featured: boolean;
  availability: PropertyAvailability;
  createdAt: string;
  updatedAt?: string;
}

export interface FirestoreLead {
  id: string;
  customerName: string;
  mobileNumber: string;
  email?: string;
  propertyId?: string;
  propertyName: string;
  message?: string;
  enquiryDate: string;
  status: LeadStatus;
  source?: string;
  updatedAt?: string;
}

export interface FilterState {
  priceRange: string; // 'all' | 'under-50l' | '50l-1cr' | 'above-1cr'
  feature: string; // 'all' | 'lake-touch' | 'highway-touch' | 'flexible' | 'agricultural'
  distance: string; // 'all' | 'under-35' | '35-50' | 'above-50'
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
