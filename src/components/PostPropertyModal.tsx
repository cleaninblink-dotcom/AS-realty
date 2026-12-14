import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Trees,
  Home,
  Upload,
  ImagePlus,
  Trash2,
  RefreshCw,
  MapPin,
  Maximize2,
  IndianRupee,
  FileText,
  User,
  Phone,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  ArrowRight,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { PreparedPropertyImage, SubmittedPropertyType } from '../types';
import { MAX_PROPERTY_IMAGES, preparePropertyImage } from '../lib/image-storage';
import {
  formatIndianCurrency,
  submitPublicProperty,
  SubmittedPropertyResult,
  validateIndianMobile,
} from '../lib/firestore-service';
import { COMPANY_DETAILS } from '../data/properties';

interface PostPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewPostedProperty?: (slug: string) => void;
}

export const PostPropertyModal: React.FC<PostPropertyModalProps> = ({
  isOpen,
  onClose,
  onViewPostedProperty,
}) => {
  const [propertyType, setPropertyType] = useState<SubmittedPropertyType | null>(null);
  const [images, setImages] = useState<PreparedPropertyImage[]>([]);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [location, setLocation] = useState('');
  const [areaInput, setAreaInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [description, setDescription] = useState('');

  const [ownerName, setOwnerName] = useState('');
  const [ownerMobile, setOwnerMobile] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmittedPropertyResult | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIndexRef = useRef<number | null>(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const isResidential = propertyType === 'residential';
  const areaUnitLabel = isResidential ? 'Square Feet' : 'Acres';
  const parsedPrice = Number(priceInput.replace(/,/g, '').trim());
  const formattedPricePreview =
    Number.isFinite(parsedPrice) && parsedPrice > 0 ? formatIndianCurrency(parsedPrice) : null;

  const handleAddFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setImageError(null);
    const remainingSlots = MAX_PROPERTY_IMAGES - images.length;
    if (remainingSlots <= 0) {
      setImageError(`You can upload up to ${MAX_PROPERTY_IMAGES} images per property.`);
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, remainingSlots);
    setImageProcessing(true);
    try {
      const prepared: PreparedPropertyImage[] = [];
      for (const file of filesToProcess) {
        const item = await preparePropertyImage(file);
        prepared.push(item);
      }
      setImages((prev) => [...prev, ...prepared].slice(0, MAX_PROPERTY_IMAGES));
      if (fileList.length > remainingSlots) {
        setImageError(`Only ${MAX_PROPERTY_IMAGES} images are allowed. Extra files were skipped.`);
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Failed to process selected image.');
    } finally {
      setImageProcessing(false);
    }
  };

  const handleTriggerReplace = (index: number) => {
    replaceTargetIndexRef.current = index;
    replaceFileInputRef.current?.click();
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetIdx = replaceTargetIndexRef.current;
    e.target.value = '';
    replaceTargetIndexRef.current = null;
    if (!file || targetIdx === null) return;

    setImageError(null);
    setImageProcessing(true);
    try {
      const prepared = await preparePropertyImage(file);
      setImages((prev) => prev.map((item, idx) => (idx === targetIdx ? prepared : item)));
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Failed to replace image.');
    } finally {
      setImageProcessing(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
    setImageError(null);
  };

  const handleResetAll = () => {
    setPropertyType(null);
    setImages([]);
    setImageError(null);
    setLocation('');
    setAreaInput('');
    setPriceInput('');
    setDescription('');
    setOwnerName('');
    setOwnerMobile('');
    setFormError(null);
    setSubmissionResult(null);
    setCopiedUrl(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;
    setFormError(null);

    if (!propertyType) {
      setFormError('Step 1: Please select Agriculture Land or Residential Plot.');
      return;
    }
    if (images.length === 0) {
      setFormError('Step 2: Please upload at least one property image (JPG, JPEG, PNG, or WEBP).');
      return;
    }
    const cleanLocation = location.trim();
    if (cleanLocation.length < 2) {
      setFormError('Step 3: Please enter a valid property location or village/area.');
      return;
    }
    const numericArea = Number(areaInput.trim());
    if (!Number.isFinite(numericArea) || numericArea <= 0) {
      setFormError(`Step 3: Please enter a valid property area in ${areaUnitLabel}.`);
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Step 3: Please enter a valid Total Property Price in ₹.');
      return;
    }
    if (ownerName.trim().length < 2) {
      setFormError("Owner Contact Details: Please enter the owner's full name.");
      return;
    }
    const validMobile = validateIndianMobile(ownerMobile);
    if (!validMobile) {
      setFormError(
        'Owner Contact Details: Please enter a valid 10-digit Indian mobile number (e.g., 9876543210).'
      );
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await submitPublicProperty({
        propertyType,
        images,
        location: cleanLocation,
        areaValue: numericArea,
        totalPriceValue: parsedPrice,
        description: description.trim() || undefined,
        ownerName: ownerName.trim(),
        ownerMobile: validMobile,
      });
      setSubmissionResult(result);

      // Open user's WhatsApp automatically with owner name, number, details & property link
      const waAnchor = document.createElement('a');
      waAnchor.href = result.whatsappUrl;
      waAnchor.target = '_blank';
      waAnchor.rel = 'noopener noreferrer';
      waAnchor.style.display = 'none';
      document.body.appendChild(waAnchor);
      waAnchor.click();
      document.body.removeChild(waAnchor);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to publish your property right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const handleCopyListingUrl = async () => {
    if (!submissionResult) return;
    try {
      await navigator.clipboard.writeText(submissionResult.listingUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      id="post-property-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#072618]/80 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        id="post-property-modal-card"
        className="relative w-full max-w-3xl my-4 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94dvh]"
      >
        {/* Top Accent Strip */}
        <div
          className={`h-1.5 w-full transition-colors duration-500 ${
            isResidential
              ? 'bg-gradient-to-r from-[#0B2545] via-[#2563EB] to-[#0284C7]'
              : 'bg-gradient-to-r from-[#0D3823] via-[#C5A059] to-[#0D3823]'
          }`}
        />

        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-200 bg-[#F8F9FA] flex items-start justify-between gap-4 shrink-0">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
                isResidential
                  ? 'bg-blue-100 text-[#1D4ED8] border border-blue-200'
                  : 'bg-[#0D3823] text-[#E6C687]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Nagpur Acres • Direct Property Submission
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#0D3823]">
              {submissionResult ? 'Property Published Live' : 'Post Your Property'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {submissionResult
                ? 'Your listing is now live on Nagpur Acres with private owner contact protection.'
                : 'Submit Agriculture Land or Residential Plots directly for instant publication.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-2 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Close Post Your Property form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {submissionResult ? (
            /* Confirmation Screen */
            <div className="space-y-6 py-2">
              <div className="text-center space-y-2.5">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0D3823] text-[#E6C687] text-xs font-bold">
                  Property ID: {submissionResult.record.propertyCode}
                </div>
                <h3 className="text-2xl font-serif-luxury font-bold text-[#0D3823]">
                  Your Property is Live on Nagpur Acres!
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  Your {submissionResult.record.categoryLabel} in{' '}
                  <strong className="text-slate-900">{submissionResult.record.location}</strong> has
                  been published automatically, while your mobile number remains strictly private.
                </p>
              </div>

              {/* Direct WhatsApp + Auto-Publish Status */}
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-emerald-950">
                <div className="flex items-start gap-3">
                  <MessageSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Property Posted Automatically &amp; WhatsApp Ready
                    </p>
                    <p className="text-emerald-800 text-xs mt-0.5">
                      Your owner name, mobile number, and property listing link have been prepared
                      to send to Nagpur Acres (+91 87677 82263) via your WhatsApp.
                    </p>
                  </div>
                </div>
                <a
                  href={submissionResult.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shrink-0 shadow-sm"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                </a>
              </div>

              {/* Live Listing Details & Unique URL */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F9FA] border border-slate-200 space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Category
                    </span>
                    <strong className="text-[#0D3823]">
                      {submissionResult.record.categoryLabel}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Area
                    </span>
                    <strong className="text-[#0D3823]">{submissionResult.record.areaDisplay}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Total Price
                    </span>
                    <strong className="text-[#0D3823]">
                      {submissionResult.record.totalPriceDisplay}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Location
                    </span>
                    <strong className="text-[#0D3823]">{submissionResult.record.location}</strong>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1.5">
                    Unique Public Listing URL
                  </span>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={submissionResult.listingUrl}
                      className="flex-1 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={handleCopyListingUrl}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:text-[#0D3823] font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Post Another Property
                </button>
                {onViewPostedProperty && (
                  <button
                    type="button"
                    onClick={() => {
                      const slug = submissionResult.record.slug;
                      onClose();
                      onViewPostedProperty(slug);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer"
                  >
                    <span>View Live Listing</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Submission Form */
            <form onSubmit={handleSubmit} className="space-y-7">
              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* STEP 1: Select Property Type */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#0D3823] text-[#E6C687] text-[11px] font-bold uppercase tracking-wider">
                    Step 1
                  </span>
                  <h3 className="text-base sm:text-lg font-serif-luxury font-bold text-[#0D3823]">
                    What type of property do you want to post?{' '}
                    <span className="text-red-500">*</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setPropertyType('agricultural')}
                    className={`p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                      propertyType === 'agricultural'
                        ? 'border-[#0D3823] bg-emerald-50/70 shadow-md'
                        : 'border-slate-200 bg-white hover:border-[#C5A059]'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        propertyType === 'agricultural'
                          ? 'bg-[#0D3823] text-[#E6C687]'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <Trees className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-serif-luxury font-bold text-lg text-[#0D3823] block">
                        Agriculture Land
                      </span>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        Farmland, highway-touch &amp; acreage parcels (measured in Acres)
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPropertyType('residential')}
                    className={`p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                      propertyType === 'residential'
                        ? 'border-[#2563EB] bg-blue-50/70 shadow-md'
                        : 'border-slate-200 bg-white hover:border-blue-400'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        propertyType === 'residential'
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-blue-50 text-[#2563EB]'
                      }`}
                    >
                      <Home className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-serif-luxury font-bold text-lg text-[#0B2545] block">
                        Residential Plot
                      </span>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        Sanctioned housing, villa &amp; layout plots (measured in Sq. Ft.)
                      </span>
                    </div>
                  </button>
                </div>
              </section>

              {/* STEP 2: Upload Property Images */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#0D3823] text-[#E6C687] text-[11px] font-bold uppercase tracking-wider">
                      Step 2
                    </span>
                    <h3 className="text-base sm:text-lg font-serif-luxury font-bold text-[#0D3823]">
                      Upload Property Images <span className="text-red-500">*</span>
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {images.length}/{MAX_PROPERTY_IMAGES} uploaded • JPG, JPEG, PNG, WEBP
                  </span>
                </div>

                <input
                  ref={multiFileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(e) => {
                    void handleAddFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <input
                  ref={replaceFileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleReplaceFile(e)}
                  className="hidden"
                />

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    void handleAddFiles(e.dataTransfer.files);
                  }}
                  onClick={() => multiFileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      multiFileInputRef.current?.click();
                    }
                  }}
                  className="border-2 border-dashed border-slate-300 hover:border-[#C5A059] rounded-2xl p-5 sm:p-6 bg-[#F8F9FA] text-center cursor-pointer transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center mx-auto mb-2.5 text-[#0D3823]">
                    {imageProcessing ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-5 h-5" />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#0D3823]">
                    {imageProcessing
                      ? 'Optimizing uploaded photos...'
                      : 'Click or drag & drop property photos here'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select multiple photos at once (JPG, JPEG, PNG, WEBP)
                  </p>
                </div>

                {imageError && (
                  <p className="text-xs font-medium text-red-600">{imageError}</p>
                )}

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {images.map((img, idx) => (
                      <div
                        key={img.id}
                        className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-100 group"
                      >
                        <img
                          src={img.thumbnailData}
                          alt={`Property upload ${idx + 1}`}
                          className="w-full aspect-[4/3] object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-[#0D3823]/90 text-[#E6C687] text-[10px] font-bold">
                            Cover
                          </span>
                        )}
                        <div className="p-1.5 bg-white border-t border-slate-200 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleTriggerReplace(idx)}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                            title="Replace image"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Replace</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                            title="Remove image"
                            aria-label={`Remove image ${idx + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* STEP 3: Property Details */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#0D3823] text-[#E6C687] text-[11px] font-bold uppercase tracking-wider">
                    Step 3
                  </span>
                  <h3 className="text-base sm:text-lg font-serif-luxury font-bold text-[#0D3823]">
                    Property Details
                  </h3>
                </div>

                {/* Location */}
                <div>
                  <label
                    htmlFor="post-property-location"
                    className="block text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
                  >
                    1. Property Location (City, Village, Area or Complete Address){' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="post-property-location"
                      type="text"
                      required
                      maxLength={200}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Wardha Road, Jamtha, Nagpur or Hingna Village"
                      className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-[#F8F9FA] border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>
                </div>

                {/* Dynamic Area + Total Price */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="post-property-area"
                      className="block text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
                    >
                      2. Property Area ({propertyType ? areaUnitLabel : 'Select Type in Step 1'}){' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <Maximize2 className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="post-property-area"
                        type="number"
                        step="any"
                        min="0.01"
                        required
                        disabled={!propertyType}
                        value={areaInput}
                        onChange={(e) => setAreaInput(e.target.value)}
                        placeholder={
                          propertyType === 'residential'
                            ? 'e.g. 1500'
                            : propertyType === 'agricultural'
                              ? 'e.g. 5.5'
                              : 'Select property type first'
                        }
                        className="w-full pl-10 pr-28 py-2.5 sm:py-3 bg-[#F8F9FA] border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#C5A059] focus:bg-white disabled:opacity-60"
                      />
                      <span
                        className={`absolute right-2 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          propertyType === 'residential'
                            ? 'bg-blue-100 text-[#1D4ED8]'
                            : 'bg-emerald-100 text-[#0D3823]'
                        }`}
                      >
                        {propertyType ? areaUnitLabel : 'Unit'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="post-property-price"
                      className="block text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
                    >
                      3. Total Property Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="post-property-price"
                        type="number"
                        step="any"
                        min="1000"
                        required
                        value={priceInput}
                        onChange={(e) => setPriceInput(e.target.value)}
                        placeholder="e.g. 4500000"
                        className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-[#F8F9FA] border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#C5A059] focus:bg-white"
                      />
                    </div>
                    {formattedPricePreview && (
                      <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                        Formatted Total Price: {formattedPricePreview}
                      </p>
                    )}
                  </div>
                </div>

                {/* Optional Description */}
                <div>
                  <label
                    htmlFor="post-property-description"
                    className="block text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
                  >
                    4. Property Description{' '}
                    <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                    <textarea
                      id="post-property-description"
                      rows={3}
                      maxLength={2000}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Road frontage, water availability, boundary fencing, NMRDA/RL sanction or 7/12 status..."
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F8F9FA] border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>
                </div>
              </section>

              {/* SEPARATE BLOCK: Owner Contact Details (Strictly Private) */}
              <section className="p-4 sm:p-5 rounded-2xl bg-[#0D3823]/[0.03] border-2 border-[#0D3823]/20 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="text-base sm:text-lg font-serif-luxury font-bold text-[#0D3823]">
                      Owner Contact Details
                    </h3>
                    <p className="text-xs text-slate-600">
                      Shared securely only with the {COMPANY_DETAILS.name} administrator.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D3823] text-[#E6C687] text-[11px] font-bold self-start">
                    <Lock className="w-3 h-3" />
                    Never Shown Publicly
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="post-owner-name"
                      className="block text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
                    >
                      Owner&apos;s Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="post-owner-name"
                        type="text"
                        required
                        maxLength={120}
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g. Suresh Deshmukh"
                        className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="post-owner-mobile"
                      className="block text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
                    >
                      Owner&apos;s Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="post-owner-mobile"
                        type="tel"
                        required
                        maxLength={20}
                        value={ownerMobile}
                        onChange={(e) => setOwnerMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Submit Button */}
              <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                  <span>
                    Sends your name, number &amp; property link to +91 87677 82263 and posts live.
                  </span>
                </p>

                <button
                  id="submit-post-property-btn"
                  type="submit"
                  disabled={isSubmitting || imageProcessing}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    isResidential
                      ? 'bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] hover:from-[#1E40AF] hover:to-[#0369A1] text-white'
                      : 'bg-gradient-to-r from-[#0D3823] via-[#134E31] to-[#0D3823] hover:from-[#072618] hover:to-[#0D3823] text-[#E6C687]'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Posting &amp; Opening WhatsApp...</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-4 h-4" />
                      <span>Send on WhatsApp &amp; Post Property</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
