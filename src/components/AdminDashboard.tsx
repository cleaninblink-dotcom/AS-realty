import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Images,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
  X,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { ADMIN_EMAIL, useAuth } from '../context/AuthContext';
import {
  SubmittedPropertyOwnerRecord,
  SubmittedPropertyRecord,
  SubmittedPropertyStatus,
} from '../types';
import {
  buildPropertyListingUrl,
  deleteAdminSubmittedProperty,
  fetchSubmittedPropertyImages,
  subscribeAdminSubmittedOwners,
  subscribeAdminSubmittedProperties,
  toggleAdminPropertyPublished,
  updateAdminSubmittedProperty,
} from '../lib/firestore-service';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onOpenListing: (slug: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToSite,
  onOpenListing,
}) => {
  const { user, loading: authLoading, isAdmin, signInWithGoogle, signOut, error: authError } =
    useAuth();

  const [properties, setProperties] = useState<SubmittedPropertyRecord[]>([]);
  const [ownersMap, setOwnersMap] = useState<Record<string, SubmittedPropertyOwnerRecord>>({});
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');

  // Image viewer modal state
  const [galleryProperty, setGalleryProperty] = useState<SubmittedPropertyRecord | null>(null);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);

  // Edit modal state
  const [editingProperty, setEditingProperty] = useState<SubmittedPropertyRecord | null>(null);
  const [editLocation, setEditLocation] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<SubmittedPropertyStatus>('Available');
  const [editPublished, setEditPublished] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setProperties([]);
      setOwnersMap({});
      return;
    }

    setDataLoading(true);
    setDataError(null);

    const unsubProps = subscribeAdminSubmittedProperties(
      (items) => {
        setProperties(items);
        setDataLoading(false);
      },
      (err) => {
        setDataError(err.message);
        setDataLoading(false);
      }
    );

    const unsubOwners = subscribeAdminSubmittedOwners(
      (map) => {
        setOwnersMap(map);
      },
      (err) => {
        setDataError(err.message);
      }
    );

    return () => {
      unsubProps();
      unsubOwners();
    };
  }, [isAdmin]);

  const handleCopyUrl = async (record: SubmittedPropertyRecord) => {
    const url = buildPropertyListingUrl(record.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(record.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleOpenGallery = async (record: SubmittedPropertyRecord) => {
    setGalleryProperty(record);
    setGalleryImages([record.thumbnailData]);
    setGalleryLoading(true);
    const fullImages = await fetchSubmittedPropertyImages(record.id);
    if (fullImages.length > 0) {
      setGalleryImages(fullImages);
    }
    setGalleryLoading(false);
  };

  const handleOpenEdit = (record: SubmittedPropertyRecord) => {
    setEditingProperty(record);
    setEditLocation(record.location);
    setEditArea(String(record.areaValue));
    setEditPrice(String(record.totalPriceValue));
    setEditDescription(record.description || '');
    setEditStatus(record.status);
    setEditPublished(record.published);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProperty) return;
    const areaNum = Number(editArea);
    const priceNum = Number(editPrice);
    if (!editLocation.trim() || !Number.isFinite(areaNum) || areaNum <= 0 || !Number.isFinite(priceNum) || priceNum <= 0) {
      setDataError('Please provide valid location, area, and price values.');
      return;
    }

    setSavingEdit(true);
    setDataError(null);
    try {
      await updateAdminSubmittedProperty(editingProperty.id, {
        location: editLocation.trim(),
        areaValue: areaNum,
        totalPriceValue: priceNum,
        description: editDescription.trim() || undefined,
        status: editStatus,
        published: editPublished,
      });
      setEditingProperty(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleTogglePublish = async (record: SubmittedPropertyRecord) => {
    setDataError(null);
    try {
      await toggleAdminPropertyPublished(record.id, !record.published);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update visibility.');
    }
  };

  const handleDelete = async (propertyId: string) => {
    setDeletingId(propertyId);
    setDataError(null);
    try {
      await deleteAdminSubmittedProperty(propertyId);
      setConfirmDeleteId(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete listing.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProperties = properties.filter((item) => {
    const q = searchFilter.toLowerCase().trim();
    if (!q) return true;
    const owner = ownersMap[item.id];
    return (
      item.propertyCode.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      (owner?.ownerName || '').toLowerCase().includes(q) ||
      (owner?.ownerMobile || '').toLowerCase().includes(q)
    );
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#C5A059] border-t-[#0D3823] animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#0D3823]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0D3823] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 border-b-4 border-b-[#C5A059] p-7 sm:p-8 shadow-2xl space-y-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#0D3823] text-[#E6C687] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-serif-luxury font-bold text-[#0D3823]">
              Nagpur Acres Admin Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Sign in with the authorized administrator Google account to manage submitted listings
              and private owner contact details.
            </p>
          </div>
          {authError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 px-5 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer transition-colors"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={onBackToSite}
            className="text-xs font-semibold text-slate-500 hover:text-[#0D3823] cursor-pointer"
          >
            Back to Public Website
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 p-7 sm:p-8 shadow-xl space-y-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-serif-luxury font-bold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Signed in as <strong>{user.email}</strong>
            {!user.emailVerified ? ' (email not verified)' : ''}. Only the verified Nagpur Acres
            administrator ({ADMIN_EMAIL}) can access owner contacts and dashboard controls.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] pb-16">
      {/* Top Admin Header */}
      <header className="bg-[#0D3823] border-b border-[#C5A059]/40 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Public Site</span>
            </button>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E6C687]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Admin Console</span>
              </div>
              <h1 className="text-lg sm:text-xl font-cinzel font-bold tracking-wide">
                Nagpur Acres Submissions
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-200">{user.email}</span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#072618] border border-[#C5A059]/50 hover:border-[#E6C687] text-[#E6C687] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Metrics Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Submitted
            </span>
            <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#0D3823] mt-1">
              {properties.length}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Published Live
            </span>
            <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-emerald-700 mt-1">
              {properties.filter((p) => p.published).length}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Unpublished
            </span>
            <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-amber-700 mt-1">
              {properties.filter((p) => !p.published).length}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              WhatsApp Shared
            </span>
            <p className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#1D4ED8] mt-1">
              {
                Object.values<SubmittedPropertyOwnerRecord>(ownersMap).filter(
                  (o) => o.whatsappStatus === 'sent' || o.whatsappStatus === 'user_whatsapp'
                ).length
              }
            </p>
          </div>
        </div>

        {/* Search Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search by Property ID, location, owner name, or mobile..."
            className="w-full sm:max-w-md px-4 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm focus:outline-none focus:border-[#C5A059] focus:bg-white"
          />
          <span className="text-xs font-semibold text-slate-600">
            Showing {filteredProperties.length} of {properties.length} properties
          </span>
        </div>

        {dataError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium">
            {dataError}
          </div>
        )}

        {/* Submitted Properties List */}
        {dataLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <div className="w-8 h-8 rounded-full border-4 border-[#C5A059] border-t-[#0D3823] animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-600">Loading submitted listings...</p>
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-lg font-serif-luxury font-bold text-[#0D3823]">
              No submitted properties found
            </p>
            <p className="text-xs sm:text-sm text-slate-500">
              Properties submitted through &quot;Post Your Property&quot; appear here automatically
              alongside confidential owner contact details.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProperties.map((item) => {
              const owner = ownersMap[item.id];
              const isPublished = item.published;
              const formattedDate = new Date(item.createdAt).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              const ownerPhoneDigits = (owner?.ownerMobile || '').replace(/\D/g, '');
              const ownerWhatsappLink =
                ownerPhoneDigits.length >= 10
                  ? `https://wa.me/${ownerPhoneDigits}`
                  : undefined;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4 sm:p-6"
                >
                  <div className="flex flex-col lg:flex-row gap-5">
                    {/* Thumbnail & Image Count */}
                    <div className="w-full lg:w-56 shrink-0 space-y-2">
                      <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                        <img
                          src={item.thumbnailData}
                          alt={`${item.categoryLabel} in ${item.location}`}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isPublished
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-600 text-white'
                          }`}
                        >
                          {isPublished ? 'Published' : 'Unpublished'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleOpenGallery(item)}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                      >
                        <Images className="w-3.5 h-3.5" />
                        <span>View Images ({item.imageCount})</span>
                      </button>
                    </div>

                    {/* Listing Details & Private Owner Block */}
                    <div className="flex-1 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="px-2.5 py-0.5 rounded-md bg-[#0D3823] text-[#E6C687] font-mono text-xs font-bold">
                              {item.propertyCode}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                item.propertyType === 'residential'
                                  ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                                  : 'bg-emerald-50 text-[#0D3823] border border-emerald-200'
                              }`}
                            >
                              {item.categoryLabel}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                              {item.status}
                            </span>
                          </div>
                          <h2 className="text-lg sm:text-xl font-serif-luxury font-bold text-[#0D3823] flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-[#C5A059] shrink-0" />
                            <span>{item.location}</span>
                          </h2>
                        </div>

                        <div className="text-left sm:text-right">
                          <span className="text-lg font-serif-luxury font-bold text-[#0D3823] block">
                            {item.totalPriceDisplay}
                          </span>
                          <span className="text-xs font-semibold text-slate-600">
                            Area: {item.areaDisplay}
                          </span>
                        </div>
                      </div>

                      {item.description && (
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {/* Private Owner Contact Block */}
                      <div className="p-3.5 rounded-xl bg-[#0D3823]/[0.04] border border-[#0D3823]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[#0D3823]">
                              <User className="w-3.5 h-3.5 text-[#C5A059]" />
                              <span>{owner?.ownerName || 'Owner record unavailable'}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900">
                              <Phone className="w-3.5 h-3.5 text-emerald-700" />
                              <span>{owner?.ownerMobile || '—'}</span>
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Submitted: {formattedDate}
                            </span>
                            {owner?.whatsappStatus === 'sent' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3 h-3" />
                                WhatsApp API Sent
                              </span>
                            ) : owner?.whatsappStatus === 'user_whatsapp' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3 h-3" />
                                Sent via Owner WhatsApp
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                                <AlertTriangle className="w-3 h-3" />
                                WhatsApp: {owner?.whatsappStatus || 'pending'}
                              </span>
                            )}
                          </div>
                        </div>

                        {ownerWhatsappLink && (
                          <a
                            href={ownerWhatsappLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Chat Owner</span>
                          </a>
                        )}
                      </div>

                      {/* Admin Action Toolbar */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Copied Link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>

                        {isPublished && (
                          <button
                            type="button"
                            onClick={() => onOpenListing(item.slug)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open Listing</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] border border-blue-200 text-xs font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(item)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            isPublished
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {isPublished ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Unpublish</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Republish</span>
                            </>
                          )}
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => void handleDelete(item.id)}
                              className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              {deletingId === item.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Admin Images Viewer Modal */}
      {galleryProperty && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGalleryProperty(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-serif-luxury font-bold text-lg text-[#0D3823]">
                  Uploaded Photos — {galleryProperty.propertyCode}
                </h3>
                <p className="text-xs text-slate-500">{galleryProperty.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryProperty(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              {galleryLoading && (
                <p className="text-xs text-slate-500 col-span-full">Loading full-resolution images...</p>
              )}
              {galleryImages.map((src, idx) => (
                <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={src}
                    alt={`${galleryProperty.propertyCode} view ${idx + 1}`}
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Listing Modal */}
      {editingProperty && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingEdit) setEditingProperty(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden border border-slate-200 shadow-2xl">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-[#F8F9FA]">
              <h3 className="font-serif-luxury font-bold text-xl text-[#0D3823]">
                Edit Listing ({editingProperty.propertyCode})
              </h3>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingProperty(null)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEdit(e)} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#0D3823] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0D3823] mb-1">
                    Area ({editingProperty.areaUnit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={editArea}
                    onChange={(e) => setEditArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0D3823] mb-1">
                    Total Price (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="1000"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#0D3823] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#0D3823] mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as SubmittedPropertyStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm"
                  >
                    <option value="Available">Available</option>
                    <option value="Urgent Sale">Urgent Sale</option>
                    <option value="Under Discussion">Under Discussion</option>
                    <option value="Sold Out">Sold Out</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#0D3823] mb-1">
                    Visibility
                  </label>
                  <select
                    value={editPublished ? 'published' : 'unpublished'}
                    onChange={(e) => setEditPublished(e.target.value === 'published')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-sm"
                  >
                    <option value="published">Published Live</option>
                    <option value="unpublished">Unpublished (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditingProperty(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
