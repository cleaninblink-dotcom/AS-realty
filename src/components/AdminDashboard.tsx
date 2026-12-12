import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Star,
  Search,
  Building2,
  MessageSquare,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  X,
  Lock,
  Image as ImageIcon,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  FirestoreProperty,
  FirestoreLead,
  PropertyAvailability,
  PropertyCategoryType,
  LeadStatus,
} from '../types';
import {
  subscribeAllPropertiesAdmin,
  subscribeAllLeadsAdmin,
  upsertFirestoreProperty,
  updateFirestorePropertyQuick,
  deleteFirestoreProperty,
  importDefaultPropertiesToFirestore,
  updateFirestoreLeadStatus,
  deleteFirestoreLead,
  isValidHttpsUrl,
} from '../lib/firestore-service';
import { compressImageForUpload } from '../lib/image-storage';
import { PROPERTIES, COMPANY_DETAILS } from '../data/properties';

interface AdminDashboardProps {
  customImages: Record<string, string>;
  onUploadImage: (propertyId: string | number, dataUrl: string, fileName?: string) => Promise<void> | void;
  onRemoveImage: (propertyId: string | number) => Promise<void> | void;
  onNavigate: (path: string) => void;
}

interface PropertyFormState {
  id: string;
  propertyNumber: string;
  title: string;
  propertyType: PropertyCategoryType;
  category: 'agricultural' | 'residential';
  price: string;
  ratePerAcre: string;
  priceValue: string;
  location: string;
  googleMapsUrl: string;
  area: string;
  acresValue: string;
  sqft: string;
  bedrooms: string;
  bathrooms: string;
  roadAccess: string;
  waterSource: string;
  distanceKm: string;
  facing: string;
  dimensions: string;
  suitableFor: string;
  specialFeature: string;
  description: string;
  featuresText: string;
  externalImagesText: string;
  featured: boolean;
  availability: PropertyAvailability;
}

const PROPERTY_TYPES: PropertyCategoryType[] = [
  'Agricultural Land',
  'Plot',
  'Flat',
  'Duplex',
  'Commercial',
];

const AVAILABILITY_OPTIONS: PropertyAvailability[] = [
  'Available',
  'Urgent Sale',
  'Under Discussion',
  'Sold Out',
  'Hidden',
];

const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'Converted', 'Closed'];

function createEmptyForm(): PropertyFormState {
  const randomSuffix = Math.random().toString(36).substring(2, 6);
  return {
    id: `prop-${Date.now().toString(36)}-${randomSuffix}`,
    propertyNumber: '',
    title: '',
    propertyType: 'Plot',
    category: 'residential',
    price: '',
    ratePerAcre: '',
    priceValue: '',
    location: '',
    googleMapsUrl: '',
    area: '',
    acresValue: '',
    sqft: '',
    bedrooms: '',
    bathrooms: '',
    roadAccess: '',
    waterSource: '',
    distanceKm: '',
    facing: '',
    dimensions: '',
    suitableFor: '',
    specialFeature: '',
    description: '',
    featuresText: '',
    externalImagesText: '',
    featured: false,
    availability: 'Available',
  };
}

function propertyToFormState(prop: FirestoreProperty): PropertyFormState {
  return {
    id: prop.id,
    propertyNumber: prop.propertyNumber || '',
    title: prop.title || prop.name || '',
    propertyType: prop.propertyType,
    category: prop.category,
    price: prop.totalPrice || prop.price || '',
    ratePerAcre: prop.ratePerAcre || '',
    priceValue: prop.priceValue ? String(prop.priceValue) : '',
    location: prop.location || '',
    googleMapsUrl: prop.googleMapsUrl || '',
    area: prop.area || '',
    acresValue: prop.acresValue !== undefined ? String(prop.acresValue) : '',
    sqft: prop.sqft !== undefined ? String(prop.sqft) : '',
    bedrooms: prop.bedrooms !== undefined ? String(prop.bedrooms) : '',
    bathrooms: prop.bathrooms !== undefined ? String(prop.bathrooms) : '',
    roadAccess: prop.roadAccess || '',
    waterSource: prop.waterSource || '',
    distanceKm: prop.distanceKm !== undefined ? String(prop.distanceKm) : '',
    facing: prop.facing || '',
    dimensions: prop.dimensions || '',
    suitableFor: prop.suitableFor || '',
    specialFeature: prop.specialFeature || '',
    description: prop.description || '',
    featuresText: (prop.features || []).join('\n'),
    externalImagesText: (prop.images || []).join('\n'),
    featured: Boolean(prop.featured),
    availability: prop.availability,
  };
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  customImages,
  onUploadImage,
  onRemoveImage,
  onNavigate,
}) => {
  const { user, isAdmin, loading, error: authError, signInWithGoogle, signOut, clearError } = useAuth();

  const [activeTab, setActiveTab] = useState<'properties' | 'leads'>('properties');
  const [properties, setProperties] = useState<FirestoreProperty[]>([]);
  const [leads, setLeads] = useState<FirestoreLead[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters
  const [propSearch, setPropSearch] = useState('');
  const [propTypeFilter, setPropTypeFilter] = useState<string>('all');
  const [propStatusFilter, setPropStatusFilter] = useState<string>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>('all');

  // Import state
  const [isImporting, setIsImporting] = useState(false);

  // Add/Edit Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<FirestoreProperty | null>(null);
  const [formState, setFormState] = useState<PropertyFormState>(createEmptyForm);
  const [pendingPhotoDataUrl, setPendingPhotoDataUrl] = useState<string | null>(null);
  const [pendingPhotoFileName, setPendingPhotoFileName] = useState<string | undefined>(undefined);
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'property' | 'lead';
    id: string;
    label: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Subscribe to Firestore properties & leads when authenticated as verified admin
  useEffect(() => {
    if (!isAdmin) {
      setProperties([]);
      setLeads([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let propsReady = false;
    let leadsReady = false;

    const markReady = () => {
      if (propsReady && leadsReady) setDataLoading(false);
    };

    const unsubProps = subscribeAllPropertiesAdmin(
      (docs) => {
        setProperties(docs);
        propsReady = true;
        markReady();
      },
      () => {
        propsReady = true;
        markReady();
      }
    );

    const unsubLeads = subscribeAllLeadsAdmin(
      (docs) => {
        setLeads(docs);
        leadsReady = true;
        markReady();
      },
      () => {
        leadsReady = true;
        markReady();
      }
    );

    return () => {
      unsubProps();
      unsubLeads();
    };
  }, [isAdmin]);

  // Auto-dismiss status banner
  useEffect(() => {
    if (!statusBanner) return;
    const t = window.setTimeout(() => setStatusBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [statusBanner]);

  const filteredProperties = useMemo(() => {
    return properties.filter((p) => {
      if (propTypeFilter !== 'all' && p.propertyType !== propTypeFilter) return false;
      if (propStatusFilter !== 'all' && p.availability !== propStatusFilter) return false;
      if (propSearch.trim()) {
        const q = propSearch.toLowerCase().trim();
        const hay = `${p.id} ${p.title} ${p.location} ${p.propertyType} ${p.price} ${p.area}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, propSearch, propTypeFilter, propStatusFilter]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (leadStatusFilter !== 'all' && l.status !== leadStatusFilter) return false;
      if (leadSearch.trim()) {
        const q = leadSearch.toLowerCase().trim();
        const hay = `${l.customerName} ${l.mobileNumber} ${l.email || ''} ${l.propertyName} ${l.propertyId || ''} ${l.message || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, leadSearch, leadStatusFilter]);

  const existingIdsSet = useMemo(() => new Set(properties.map((p) => p.id)), [properties]);
  const missingDefaultCount = useMemo(
    () => PROPERTIES.filter((p) => !existingIdsSet.has(String(p.id))).length,
    [existingIdsSet]
  );

  const handleOpenAddModal = () => {
    setEditingProperty(null);
    setFormState(createEmptyForm());
    setPendingPhotoDataUrl(null);
    setPendingPhotoFileName(undefined);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (prop: FirestoreProperty) => {
    setEditingProperty(prop);
    setFormState(propertyToFormState(prop));
    setPendingPhotoDataUrl(null);
    setPendingPhotoFileName(undefined);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSelectPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await compressImageForUpload(file);
      setPendingPhotoDataUrl(compressed);
      setPendingPhotoFileName(file.name);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not process image file.');
    }
  };

  const handleSavePropertyForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formState.title.trim() || formState.title.trim().length < 2) {
      setFormError('Please enter a property title (at least 2 characters).');
      return;
    }
    if (!formState.location.trim() || formState.location.trim().length < 2) {
      setFormError('Please enter a valid location.');
      return;
    }
    if (!formState.price.trim()) {
      setFormError('Please enter a display price (e.g. ₹75 Lakh).');
      return;
    }
    if (!formState.area.trim()) {
      setFormError('Please enter the property area / size.');
      return;
    }
    if (formState.googleMapsUrl.trim() && !isValidHttpsUrl(formState.googleMapsUrl.trim())) {
      setFormError('Google Maps URL must start with https://');
      return;
    }

    const numericPrice = Number(formState.priceValue.replace(/,/g, '').trim() || '0');
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setFormError('Numeric price must be a valid non-negative number.');
      return;
    }

    const externalImages = formState.externalImagesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    for (const imgUrl of externalImages) {
      if (!isValidHttpsUrl(imgUrl)) {
        setFormError('Every external image URL must start with https://');
        return;
      }
    }

    const features = formState.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setIsSavingForm(true);
    try {
      const saved = await upsertFirestoreProperty(
        {
          id: formState.id.trim(),
          propertyNumber: formState.propertyNumber.trim() || undefined,
          title: formState.title.trim(),
          name: formState.title.trim(),
          propertyType: formState.propertyType,
          category: formState.category,
          type: formState.propertyType,
          price: formState.price.trim(),
          ratePerAcre: formState.ratePerAcre.trim() || formState.price.trim(),
          totalPrice: formState.price.trim(),
          totalPriceShort: formState.price.trim().slice(0, 64),
          priceValue: numericPrice,
          location: formState.location.trim(),
          googleMapsUrl: formState.googleMapsUrl.trim(),
          area: formState.area.trim(),
          acresValue: formState.acresValue.trim() ? Number(formState.acresValue) : undefined,
          sqft: formState.sqft.trim() ? Number(formState.sqft) : undefined,
          bedrooms: formState.bedrooms.trim() ? Number(formState.bedrooms) : undefined,
          bathrooms: formState.bathrooms.trim() ? Number(formState.bathrooms) : undefined,
          roadAccess: formState.roadAccess.trim() || undefined,
          waterSource: formState.waterSource.trim() || undefined,
          distanceKm: formState.distanceKm.trim() ? Number(formState.distanceKm) : undefined,
          facing: formState.facing.trim() || undefined,
          dimensions: formState.dimensions.trim() || undefined,
          suitableFor: formState.suitableFor.trim() || undefined,
          specialFeature: formState.specialFeature.trim() || undefined,
          description: formState.description.trim(),
          features,
          images: externalImages,
          featured: formState.featured,
          availability: formState.availability,
        },
        editingProperty?.createdAt
      );

      if (pendingPhotoDataUrl) {
        await onUploadImage(saved.id, pendingPhotoDataUrl, pendingPhotoFileName);
      }

      setStatusBanner({
        type: 'success',
        text: editingProperty
          ? `Updated "${saved.title}" in Firestore.`
          : `Published "${saved.title}" to Firestore.`,
      });
      setIsFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save property.');
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleImportDefaults = async () => {
    setIsImporting(true);
    setStatusBanner(null);
    try {
      const result = await importDefaultPropertiesToFirestore(PROPERTIES);
      setStatusBanner({
        type: 'success',
        text: `Imported ${result.imported} properties into Firestore (${result.skipped} already synced).`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to import default properties.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleToggleFeatured = async (prop: FirestoreProperty) => {
    try {
      await updateFirestorePropertyQuick(prop.id, { featured: !prop.featured });
      setStatusBanner({
        type: 'success',
        text: `${prop.title} ${!prop.featured ? 'marked as Featured' : 'removed from Featured'}.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update featured status.',
      });
    }
  };

  const handleChangeAvailability = async (prop: FirestoreProperty, availability: PropertyAvailability) => {
    try {
      await updateFirestorePropertyQuick(prop.id, { availability });
      setStatusBanner({
        type: 'success',
        text: `Updated "${prop.title}" status to ${availability}.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update availability.',
      });
    }
  };

  const handleChangeLeadStatus = async (lead: FirestoreLead, status: LeadStatus) => {
    try {
      await updateFirestoreLeadStatus(lead.id, status);
      setStatusBanner({
        type: 'success',
        text: `Updated enquiry from ${lead.customerName} to ${status}.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update lead status.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === 'property') {
        await deleteFirestoreProperty(deleteTarget.id);
        setStatusBanner({ type: 'success', text: `Deleted property "${deleteTarget.label}".` });
      } else {
        await deleteFirestoreLead(deleteTarget.id);
        setStatusBanner({ type: 'success', text: `Deleted enquiry from "${deleteTarget.label}".` });
      }
      setDeleteTarget(null);
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete operation failed.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  // 1. Loading Auth State
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-[#0D3823]">
          <Loader2 className="w-8 h-8 animate-spin text-[#C5A059]" />
          <p className="text-sm font-semibold">Verifying Nagpur Acres Admin Session...</p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Login Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#072618] via-[#0D3823] to-[#0B2545] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#9E7D3B] via-[#E5C378] to-[#9E7D3B]" />
          <div className="p-7 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0D3823] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Website</span>
              </button>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#0D3823] text-[10px] font-bold uppercase tracking-wider">
                <Lock className="w-3 h-3 text-[#C5A059]" />
                Protected Portal
              </span>
            </div>

            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0D3823] text-[#E6C687] border border-[#C5A059]/40 flex items-center justify-center shadow-md">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-serif-luxury font-bold text-[#0D3823]">
                Nagpur Acres Admin
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Sign in with your authorized administrator Google account to manage properties,
                availability, images, and customer enquiries.
              </p>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">{authError}</div>
                <button type="button" onClick={clearError} className="font-bold cursor-pointer">
                  ×
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                signInWithGoogle().catch(() => {});
              }}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#E6C687]" />
              <span>Sign In with Authorized Google Account</span>
            </button>

            <p className="text-[11px] text-slate-500 text-center leading-relaxed border-t border-slate-100 pt-4">
              Public admin registration is disabled. Access is enforced by Firebase Authentication
              and Firestore Security Rules.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 3. Authenticated but NOT Authorized Admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-red-200 p-7 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-serif-luxury font-bold text-slate-900">
              Admin Authorization Required
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Signed in as <strong className="text-slate-900">{user.email}</strong>. This account
              does not have administrator privileges for Nagpur Acres.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-slate-50 cursor-pointer"
            >
              Back to Website
            </button>
            <button
              type="button"
              onClick={() => {
                signOut().catch(() => {});
              }}
              className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // KPI calculations
  const totalProps = properties.length;
  const availableProps = properties.filter(
    (p) => p.availability === 'Available' || p.availability === 'Urgent Sale'
  ).length;
  const featuredProps = properties.filter((p) => p.featured).length;
  const soldOrHiddenProps = properties.filter(
    (p) => p.availability === 'Sold Out' || p.availability === 'Hidden'
  ).length;

  const newLeadsCount = leads.filter((l) => l.status === 'New').length;
  const contactedLeadsCount = leads.filter((l) => l.status === 'Contacted').length;
  const convertedLeadsCount = leads.filter((l) => l.status === 'Converted').length;

  const currentFormPreviewImage =
    pendingPhotoDataUrl ||
    (editingProperty ? customImages[editingProperty.id] || editingProperty.images?.[0] || '' : '');

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-slate-900">
      {/* Top Admin Navbar */}
      <header className="sticky top-0 z-30 bg-[#0D3823] text-white border-b-2 border-[#C5A059]/60 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-[#E6C687] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Website</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-cinzel text-sm sm:text-base font-bold tracking-wider truncate">
                NAGPUR ACRES • ADMIN
              </h1>
              <p className="text-[11px] text-emerald-200/80 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#E6C687] text-[#0D3823] font-bold text-xs uppercase tracking-wider shadow-sm hover:brightness-105 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Property</span>
            </button>

            <button
              type="button"
              onClick={() => {
                signOut().catch(() => {});
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-600/80 text-white text-xs font-semibold transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Feedback Banner */}
        {statusBanner && (
          <div
            className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 shadow-xs ${
              statusBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusBanner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-slate-500 hover:text-slate-900 font-bold cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Primary Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'properties'
                  ? 'bg-[#0D3823] text-[#E6C687] shadow-xs'
                  : 'text-slate-600 hover:text-[#0D3823]'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Properties ({totalProps})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-[#0B2545] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Customer Enquiries ({leads.length})</span>
              {newLeadsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                  {newLeadsCount} New
                </span>
              )}
            </button>
          </div>

          {missingDefaultCount > 0 && activeTab === 'properties' && (
            <button
              type="button"
              disabled={isImporting}
              onClick={handleImportDefaults}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-[#0D3823] text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              {isImporting ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
              ) : (
                <Download className="w-4 h-4 text-emerald-700" />
              )}
              <span>
                {isImporting
                  ? 'Importing Listings...'
                  : `Sync ${missingDefaultCount} Existing Website Listings to Firestore`}
              </span>
            </button>
          )}
        </div>

        {/* TAB 1: PROPERTIES MANAGEMENT */}
        {activeTab === 'properties' && (
          <div className="space-y-5">
            {/* Property KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Firestore Listings
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#0D3823] mt-1">
                  {totalProps}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Active / Available
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-emerald-700 mt-1">
                  {availableProps}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Featured
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-amber-700 mt-1">
                  {featuredProps}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sold Out / Hidden
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-slate-700 mt-1">
                  {soldOrHiddenProps}
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={propSearch}
                  onChange={(e) => setPropSearch(e.target.value)}
                  placeholder="Search by title, ID, location..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#0D3823] focus:bg-white"
                />
              </div>

              <select
                value={propTypeFilter}
                onChange={(e) => setPropTypeFilter(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0D3823] cursor-pointer"
              >
                <option value="all">All Property Types</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={propStatusFilter}
                onChange={(e) => setPropStatusFilter(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0D3823] cursor-pointer"
              >
                <option value="all">All Availability Statuses</option>
                {AVAILABILITY_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Properties List */}
            {dataLoading ? (
              <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
                <Loader2 className="w-7 h-7 animate-spin text-[#C5A059] mx-auto mb-2" />
                <p className="text-xs text-slate-500">Loading Firestore properties...</p>
              </div>
            ) : filteredProperties.length === 0 ? (
              <div className="py-14 px-6 text-center bg-white rounded-2xl border border-slate-200 space-y-4">
                <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
                <div>
                  <h3 className="text-lg font-serif-luxury font-bold text-[#0D3823]">
                    {properties.length === 0
                      ? 'No Properties in Firestore Yet'
                      : 'No Matching Properties'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mt-1">
                    {properties.length === 0
                      ? 'Click "Sync Existing Website Listings to Firestore" to import all 34 Nagpur Acres listings for live editing, or add a brand-new property.'
                      : 'Try clearing your search or filter selections.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {properties.length === 0 && (
                    <button
                      type="button"
                      onClick={handleImportDefaults}
                      disabled={isImporting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D3823] text-[#E6C687] text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Import 34 Existing Listings</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenAddModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#E6C687] text-[#0D3823] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Property</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 font-bold">Property</th>
                        <th className="py-3 px-4 font-bold">Type &amp; Section</th>
                        <th className="py-3 px-4 font-bold">Price &amp; Area</th>
                        <th className="py-3 px-4 font-bold">Featured</th>
                        <th className="py-3 px-4 font-bold">Availability</th>
                        <th className="py-3 px-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {filteredProperties.map((prop) => {
                        const thumb = customImages[prop.id] || prop.images?.[0] || '';
                        return (
                          <tr key={prop.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3 min-w-[220px]">
                                <div className="w-14 h-11 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                                  {thumb ? (
                                    <img
                                      src={thumb}
                                      alt={prop.title}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <ImageIcon className="w-4 h-4 text-slate-400" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate max-w-[230px]">
                                    {prop.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate max-w-[230px]">
                                    <MapPin className="w-3 h-3 shrink-0 text-[#C5A059]" />
                                    <span>{prop.location}</span>
                                  </p>
                                  <span className="text-[10px] font-mono text-slate-400">
                                    ID: {prop.id}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold text-xs">
                                {prop.propertyType}
                              </span>
                              <span
                                className={`block mt-1 text-[10px] font-bold uppercase tracking-wider ${
                                  prop.category === 'residential'
                                    ? 'text-blue-700'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {prop.category === 'residential'
                                  ? 'Residential Section'
                                  : 'Agricultural Section'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <p className="font-bold text-[#0D3823]">{prop.price}</p>
                              <p className="text-xs text-slate-500">{prop.area}</p>
                            </td>

                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleFeatured(prop)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  prop.featured
                                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                                    : 'bg-white border-slate-200 text-slate-400 hover:text-amber-700'
                                }`}
                                title="Toggle Featured"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    prop.featured ? 'fill-amber-500 text-amber-500' : ''
                                  }`}
                                />
                                <span>{prop.featured ? 'Featured' : 'Standard'}</span>
                              </button>
                            </td>

                            <td className="py-3.5 px-4">
                              <select
                                value={prop.availability}
                                onChange={(e) =>
                                  handleChangeAvailability(
                                    prop,
                                    e.target.value as PropertyAvailability
                                  )
                                }
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer focus:outline-none ${
                                  prop.availability === 'Available'
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : prop.availability === 'Urgent Sale'
                                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                                      : prop.availability === 'Sold Out'
                                        ? 'bg-red-50 border-red-300 text-red-700'
                                        : prop.availability === 'Hidden'
                                          ? 'bg-slate-200 border-slate-300 text-slate-700'
                                          : 'bg-blue-50 border-blue-300 text-blue-800'
                                }`}
                              >
                                {AVAILABILITY_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {prop.availability !== 'Hidden' && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigate(`/property/${prop.id}`)}
                                    className="p-2 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 cursor-pointer"
                                    title="View Live Property Page"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(prop)}
                                  className="p-2 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#0D3823] cursor-pointer"
                                  title="Edit Property"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      kind: 'property',
                                      id: prop.id,
                                      label: prop.title,
                                    })
                                  }
                                  className="p-2 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
                                  title="Delete Property"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CUSTOMER ENQUIRIES / LEADS */}
        {activeTab === 'leads' && (
          <div className="space-y-5">
            {/* Lead KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Total Enquiries
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#0B2545] mt-1">
                  {leads.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  New Leads
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-amber-600 mt-1">
                  {newLeadsCount}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Contacted
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-blue-700 mt-1">
                  {contactedLeadsCount}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Converted
                </span>
                <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-emerald-700 mt-1">
                  {convertedLeadsCount}
                </p>
              </div>
            </div>

            {/* Lead Filters */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search leads by customer name, phone, email, or property..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#0B2545] focus:bg-white"
                />
              </div>

              <select
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0B2545] cursor-pointer"
              >
                <option value="all">All Lead Statuses</option>
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Leads List */}
            {dataLoading ? (
              <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
                <Loader2 className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">Loading customer enquiries...</p>
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="py-14 px-6 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
                <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-lg font-serif-luxury font-bold text-[#0B2545]">
                  No Customer Enquiries Yet
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  When visitors submit an enquiry on any property page, site visit modal, or contact
                  form, their lead details will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredLeads.map((lead) => {
                  const cleanDigits = lead.mobileNumber.replace(/\D/g, '');
                  const waPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                  const waReplyUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
                    `Hello ${lead.customerName}, thank you for contacting ${COMPANY_DETAILS.name} regarding ${lead.propertyName}. How may we assist you?`
                  )}`;

                  return (
                    <div
                      key={lead.id}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">
                            {lead.customerName}
                          </h4>
                          {lead.source && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                              {lead.source}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar className="w-3 h-3" />
                            {formatDate(lead.enquiryDate)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <a
                            href={`tel:${lead.mobileNumber.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1.5 font-bold text-[#0D3823] hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{lead.mobileNumber}</span>
                          </a>

                          {lead.email && (
                            <a
                              href={`mailto:${lead.email}`}
                              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-blue-700"
                            >
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              <span>{lead.email}</span>
                            </a>
                          )}

                          <a
                            href={waReplyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 transition-colors"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>WhatsApp Reply</span>
                          </a>
                        </div>

                        <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#0B2545]">Property:</span>
                            <span>{lead.propertyName}</span>
                            {lead.propertyId && (
                              <button
                                type="button"
                                onClick={() => onNavigate(`/property/${lead.propertyId}`)}
                                className="text-[11px] font-mono text-blue-700 hover:underline cursor-pointer"
                              >
                                (#{lead.propertyId})
                              </button>
                            )}
                          </div>
                          {lead.message && (
                            <p className="text-slate-600 leading-relaxed">{lead.message}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            handleChangeLeadStatus(lead, e.target.value as LeadStatus)
                          }
                          className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer focus:outline-none ${
                            lead.status === 'New'
                              ? 'bg-amber-50 border-amber-300 text-amber-800'
                              : lead.status === 'Contacted'
                                ? 'bg-blue-50 border-blue-300 text-blue-800'
                                : lead.status === 'Converted'
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                  : 'bg-slate-100 border-slate-300 text-slate-600'
                          }`}
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'lead',
                              id: lead.id,
                              label: lead.customerName,
                            })
                          }
                          className="p-2.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
                          title="Delete Enquiry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ADD / EDIT PROPERTY MODAL */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSavingForm) setIsFormOpen(false);
          }}
        >
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[92vh]">
            <div className="h-1.5 bg-gradient-to-r from-[#9E7D3B] via-[#E5C378] to-[#9E7D3B] shrink-0" />
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg sm:text-xl font-serif-luxury font-bold text-[#0D3823]">
                  {editingProperty ? 'Edit Property Listing' : 'Add New Property Listing'}
                </h2>
                <p className="text-xs text-slate-500">
                  Saved directly to Firestore and published live on Nagpur Acres.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSavingForm && setIsFormOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSavePropertyForm}
              className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm"
            >
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Row 1: Title & ID */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Property Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    placeholder="e.g. Arya Nagar Road Touch Residential Plot"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Unique Property ID *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingProperty)}
                    value={formState.id}
                    onChange={(e) => setFormState({ ...formState, id: e.target.value })}
                    placeholder="e.g. prop-arya-07"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono text-xs disabled:opacity-60 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 2: Type, Section, Availability */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Property Type *
                  </label>
                  <select
                    value={formState.propertyType}
                    onChange={(e) => {
                      const nextType = e.target.value as PropertyCategoryType;
                      setFormState({
                        ...formState,
                        propertyType: nextType,
                        category:
                          nextType === 'Agricultural Land' ? 'agricultural' : 'residential',
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none cursor-pointer"
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Website Section *
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        category: e.target.value as 'agricultural' | 'residential',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none cursor-pointer"
                  >
                    <option value="agricultural">Agricultural Land (Green)</option>
                    <option value="residential">Residential Plots &amp; Homes (Blue)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Availability Status *
                  </label>
                  <select
                    value={formState.availability}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        availability: e.target.value as PropertyAvailability,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none cursor-pointer"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Price, Numeric Price, Rate */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Display Price *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                    placeholder="e.g. ₹75 Lakh"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Numeric Price (in ₹ for Sorting) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formState.priceValue}
                    onChange={(e) => setFormState({ ...formState, priceValue: e.target.value })}
                    placeholder="e.g. 7500000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Rate (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.ratePerAcre}
                    onChange={(e) => setFormState({ ...formState, ratePerAcre: e.target.value })}
                    placeholder="e.g. ₹25 L / Acre or ₹5,000 / sq.ft"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 4: Location & Google Maps URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.location}
                    onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                    placeholder="e.g. Arya Nagar, Nagpur"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Google Maps URL (https://)
                  </label>
                  <input
                    type="url"
                    value={formState.googleMapsUrl}
                    onChange={(e) => setFormState({ ...formState, googleMapsUrl: e.target.value })}
                    placeholder="https://maps.google.com/?q=Nagpur"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 5: Area, Acres / Sqft, Bedrooms, Bathrooms */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Area / Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.area}
                    onChange={(e) => setFormState({ ...formState, area: e.target.value })}
                    placeholder="1,500 sq. ft."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Sq. Ft.
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formState.sqft}
                    onChange={(e) => setFormState({ ...formState, sqft: e.target.value })}
                    placeholder="1500"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Acres
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formState.acresValue}
                    onChange={(e) => setFormState({ ...formState, acresValue: e.target.value })}
                    placeholder="5.5"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={formState.bedrooms}
                    onChange={(e) => setFormState({ ...formState, bedrooms: e.target.value })}
                    placeholder="3"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={formState.bathrooms}
                    onChange={(e) => setFormState({ ...formState, bathrooms: e.target.value })}
                    placeholder="3"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 6: Optional Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Road Access
                  </label>
                  <input
                    type="text"
                    value={formState.roadAccess}
                    onChange={(e) => setFormState({ ...formState, roadAccess: e.target.value })}
                    placeholder="e.g. Road Touch / Tar Road"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Facing / Dimensions
                  </label>
                  <input
                    type="text"
                    value={formState.facing}
                    onChange={(e) => setFormState({ ...formState, facing: e.target.value })}
                    placeholder="e.g. North / East"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Special Highlight Badge
                  </label>
                  <input
                    type="text"
                    value={formState.specialFeature}
                    onChange={(e) => setFormState({ ...formState, specialFeature: e.target.value })}
                    placeholder="e.g. RL Clear / Highway Touch"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Description & Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Property Description
                  </label>
                  <textarea
                    rows={3}
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                    placeholder="Detailed property overview, title status, and surroundings..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Key Highlights (One per line)
                  </label>
                  <textarea
                    rows={3}
                    value={formState.featuresText}
                    onChange={(e) => setFormState({ ...formState, featuresText: e.target.value })}
                    placeholder={"RL / NMRDA Sanctioned\nClear 7/12 Title\nWide Tar Road Access"}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Property Image Upload (Spark Free Plan) + External URLs */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#0D3823] block">
                      Property Photo Upload (Free Spark Storage)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Upload directly from your device (auto-compressed) or paste free HTTPS image
                      URLs below.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSelectPhotoFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D3823] text-[#E6C687] text-xs font-bold cursor-pointer hover:bg-[#072618]"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                    </button>
                    {editingProperty && customImages[editingProperty.id] && !pendingPhotoDataUrl && (
                      <button
                        type="button"
                        onClick={() => onRemoveImage(editingProperty.id)}
                        className="px-3 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                </div>

                {currentFormPreviewImage && (
                  <div className="flex items-center gap-3">
                    <img
                      src={currentFormPreviewImage}
                      alt="Property preview"
                      className="w-24 h-16 object-cover rounded-lg border border-slate-300"
                    />
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      {pendingPhotoDataUrl
                        ? 'New photo ready — will save when you click Save Property.'
                        : 'Current live photo attached.'}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Optional Additional Image URLs (https://, one per line, max 6)
                  </label>
                  <textarea
                    rows={2}
                    value={formState.externalImagesText}
                    onChange={(e) =>
                      setFormState({ ...formState, externalImagesText: e.target.value })
                    }
                    placeholder="https://example.com/property-photo.jpg"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-mono focus:border-[#0D3823] focus:outline-none"
                  />
                </div>
              </div>

              {/* Featured Checkbox */}
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.featured}
                  onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                  className="w-4 h-4 accent-[#0D3823]"
                />
                <span className="text-xs font-bold text-amber-900">
                  Mark as Featured Property (prioritized at top of listings)
                </span>
              </label>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSavingForm}
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-60"
                >
                  {isSavingForm && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingProperty ? 'Save Changes' : 'Publish Property'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setDeleteTarget(null);
          }}
        >
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-lg font-serif-luxury font-bold text-slate-900">
              Confirm Deletion
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Are you sure you want to permanently delete{' '}
              <strong className="text-slate-900">{deleteTarget.label}</strong> from Firestore? This
              action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase cursor-pointer disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
