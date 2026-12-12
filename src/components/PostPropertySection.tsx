import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  Upload,
  Home,
  Trees,
  MapPin,
  IndianRupee,
  Phone,
  User,
  Lock,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Maximize2,
  ArrowUpRight,
  PlusCircle,
  ShieldCheck,
  Link2,
  RefreshCw,
} from 'lucide-react';
import { COMPANY_DETAILS } from '../data/properties';
import { compressImageForUpload } from '../lib/image-storage';
import {
  createPostedProperty,
  generatePostedPropertyId,
  validateContactNumber,
  FirestorePostedProperty,
} from '../lib/firestore-service';

interface PostPropertySectionProps {
  onPropertyPosted: (posted: FirestorePostedProperty) => void;
  onViewSection: (sectionId: string) => void;
}

interface PendingDraft {
  id: string;
  category: 'residential' | 'agricultural';
  location: string;
  price: string;
  area?: string;
  imageData: string;
  sellerName: string;
  contactNumber: string;
  propertyLink: string;
  whatsappUrl: string;
}

interface SubmissionResult {
  posted: FirestorePostedProperty;
  sellerName: string;
  contactNumber: string;
  propertyLink: string;
  whatsappUrl: string;
}

function buildPropertyLink(propertyId: string): string {
  if (typeof window === 'undefined') return `/?property=${encodeURIComponent(propertyId)}`;
  return `${window.location.origin}/?property=${encodeURIComponent(propertyId)}`;
}

function buildSellerWhatsAppUrl(params: {
  sellerName: string;
  contactNumber: string;
  category: 'residential' | 'agricultural';
  location: string;
  price: string;
  area?: string;
  propertyLink: string;
}): string {
  const propertyType = params.category === 'residential' ? 'Residential Plot' : 'Agricultural Land';
  const formattedPrice = params.price.trim().startsWith('₹')
    ? params.price.trim()
    : `₹${params.price.trim()}`;

  const lines = [
    '*New Property Posted — Nagpur Acres*',
    `Name: ${params.sellerName.trim()}`,
    `Contact Number: ${params.contactNumber.trim()}`,
    `Property Type: ${propertyType}`,
    `Location: ${params.location.trim()}`,
    `Price: ${formattedPrice}`,
    params.area?.trim() ? `Area / Size: ${params.area.trim()}` : null,
    `Property Link: ${params.propertyLink}`,
  ].filter(Boolean);

  return `https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent(
    lines.join('\n')
  )}`;
}

export const PostPropertySection: React.FC<PostPropertySectionProps> = ({
  onPropertyPosted,
  onViewSection,
}) => {
  const [draftPropertyId, setDraftPropertyId] = useState<string>(() => generatePostedPropertyId());
  const [category, setCategory] = useState<'residential' | 'agricultural'>('residential');
  const [sellerName, setSellerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [area, setArea] = useState('');
  const [imageData, setImageData] = useState<string>('');
  const [imageFileName, setImageFileName] = useState<string>('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const [pendingDraft, setPendingDraft] = useState<PendingDraft | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const publishStartedRef = useRef<boolean>(false);
  const isPlot = category === 'residential';

  const phoneCheck = useMemo(() => validateContactNumber(contactNumber), [contactNumber]);

  const validationError = useMemo(() => {
    if (!imageData) return 'Please upload a property image.';
    if (location.trim().length < 2) return 'Please enter the property location.';
    if (!price.trim()) return 'Please enter the property price.';
    if (sellerName.trim().length < 2) return 'Please enter your name.';
    if (!phoneCheck.valid) return phoneCheck.error || 'Please enter a valid contact number.';
    return null;
  }, [imageData, location, price, sellerName, phoneCheck]);

  const isFormComplete = validationError === null;
  const propertyLink = useMemo(() => buildPropertyLink(draftPropertyId), [draftPropertyId]);

  const whatsappUrl = useMemo(() => {
    if (!isFormComplete) return '#';
    return buildSellerWhatsAppUrl({
      sellerName,
      contactNumber: phoneCheck.cleaned,
      category,
      location,
      price,
      area,
      propertyLink,
    });
  }, [isFormComplete, sellerName, phoneCheck.cleaned, category, location, price, area, propertyLink]);

  const executeAutoPublish = useCallback(
    async (draft: PendingDraft) => {
      if (publishStartedRef.current) return;
      publishStartedRef.current = true;
      setIsPublishing(true);
      setError(null);

      try {
        // Upload ONLY property image, type, location, price (and optional area) to website.
        // Seller name & contact number are NEVER stored in Firestore or shown on the website.
        const created = await createPostedProperty({
          id: draft.id,
          category: draft.category,
          location: draft.location,
          price: draft.price,
          area: draft.area,
          imageData: draft.imageData,
        });

        onPropertyPosted(created);

        setSubmission({
          posted: created,
          sellerName: draft.sellerName,
          contactNumber: draft.contactNumber,
          propertyLink: draft.propertyLink,
          whatsappUrl: draft.whatsappUrl,
        });

        // Clear pending draft and reset form for next listing
        setPendingDraft(null);
        setDraftPropertyId(generatePostedPropertyId());
        setSellerName('');
        setContactNumber('');
        setLocation('');
        setPrice('');
        setArea('');
        setImageData('');
        setImageFileName('');
      } catch (err) {
        publishStartedRef.current = false;
        setError(
          err instanceof Error
            ? err.message
            : 'Could not upload your property right now. Please tap retry below.'
        );
      } finally {
        setIsPublishing(false);
      }
    },
    [onPropertyPosted]
  );

  // Automatically publish as soon as user returns from WhatsApp (or after a short fallback if tab stayed visible)
  useEffect(() => {
    if (!pendingDraft) return;

    let leftPage = false;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        leftPage = true;
      } else if (document.visibilityState === 'visible') {
        void executeAutoPublish(pendingDraft);
      }
    };

    const handleWindowBlur = () => {
      leftPage = true;
    };

    const handleWindowFocus = () => {
      if (leftPage) {
        void executeAutoPublish(pendingDraft);
      }
    };

    // Fallback: if browser stayed focused (e.g. desktop WhatsApp app launched), publish automatically after 2.2s
    const fallbackTimer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        void executeAutoPublish(pendingDraft);
      }
    }, 2200);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      window.clearTimeout(fallbackTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [pendingDraft, executeAutoPublish]);

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setIsProcessingImage(true);
    try {
      const compressed = await compressImageForUpload(file);
      setImageData(compressed);
      setImageFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read image file.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void handleImageFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    void handleImageFile(file);
  };

  const handleSendAndPostClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isFormComplete) {
      e.preventDefault();
      setError(validationError || 'Please complete all required fields first.');
      return;
    }

    setError(null);
    publishStartedRef.current = false;

    const draft: PendingDraft = {
      id: draftPropertyId,
      category,
      location: location.trim(),
      price: price.trim(),
      area: area.trim() || undefined,
      imageData,
      sellerName: sellerName.trim(),
      contactNumber: phoneCheck.cleaned,
      propertyLink,
      whatsappUrl,
    };

    // Opens WhatsApp immediately via native <a> link, and automatically publishes once user returns
    setPendingDraft(draft);
  };

  const handleReset = () => {
    setSubmission(null);
    setPendingDraft(null);
    publishStartedRef.current = false;
    setError(null);
    setDraftPropertyId(generatePostedPropertyId());
  };

  return (
    <section
      id="post-property-section"
      className="py-16 sm:py-24 scroll-mt-28 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F1F5F9] border-t border-slate-200 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Header & Privacy Promise */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className={`w-8 h-[2px] ${isPlot ? 'bg-[#2563EB]' : 'bg-[#C5A059]'}`} />
                <span
                  className={`text-xs uppercase tracking-widest font-bold ${
                    isPlot ? 'text-[#1D4ED8]' : 'text-[#0D3823]'
                  }`}
                >
                  Nagpur Acres • Seller Listing Desk
                </span>
              </div>
              <h2
                className={`text-3xl sm:text-4xl font-serif-luxury font-bold tracking-tight ${
                  isPlot ? 'text-[#0B2545]' : 'text-[#0D3823]'
                }`}
              >
                Post Your Property
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
                Have a residential plot or agricultural land for sale in Nagpur? Fill in your
                property details below—your contact details and property link are sent directly to
                our WhatsApp, and your listing publishes automatically on the website.
              </p>
            </div>

            {/* Key Highlights */}
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    One-Click WhatsApp + Auto Post
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Tap once to send your name, contact number, property details &amp; link to our
                    WhatsApp (<strong>{COMPANY_DETAILS.phoneDisplay}</strong>). As soon as you send
                    it, your property posts automatically.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Name &amp; Contact Number Stay 100% Private
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Only your property photo, type, location, and price appear on the website—your
                    name and contact number are <strong>never displayed publicly</strong>.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0D3823] text-white border border-[#C5A059]/40 shadow-sm flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#E6C687] shrink-0" />
                <p className="text-xs text-slate-200 leading-relaxed">
                  Listed automatically under{' '}
                  <strong className="text-[#E6C687]">Residential Plots</strong> or{' '}
                  <strong className="text-[#E6C687]">Agricultural Land</strong> with a direct link
                  sent to Nagpur Acres WhatsApp.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Single-Action Post Your Property Card */}
          <div className="lg:col-span-7">
            <div
              className={`rounded-2xl bg-white border shadow-xl p-5 sm:p-8 transition-colors duration-500 ${
                isPlot
                  ? 'border-blue-200 border-b-4 border-b-[#1D4ED8]'
                  : 'border-slate-200 border-b-4 border-b-[#0D3823]'
              }`}
            >
              {submission ? (
                <div className="py-4 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Published Live on Website
                    </span>
                    <h3 className="text-2xl font-serif-luxury font-bold text-[#0D3823]">
                      Your Property Is Now Live!
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                      Your <strong>{submission.posted.propertyType}</strong> in{' '}
                      <strong>{submission.posted.location}</strong> ({submission.posted.price}) has
                      been posted automatically. Your name and phone number remain private.
                    </p>
                  </div>

                  {/* Mini Preview Card of Posted Property */}
                  <div className="max-w-md mx-auto p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-left">
                    <img
                      src={submission.posted.imageData}
                      alt={submission.posted.location}
                      className="w-20 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider block ${
                          submission.posted.category === 'residential'
                            ? 'text-[#1D4ED8]'
                            : 'text-[#0D3823]'
                        }`}
                      >
                        {submission.posted.propertyType}
                      </span>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {submission.posted.location}
                      </p>
                      <p className="text-xs font-semibold text-emerald-700">
                        {submission.posted.price}
                        {submission.posted.area ? ` • ${submission.posted.area}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Direct Link & Optional Resend */}
                  <div className="max-w-md mx-auto p-3.5 rounded-xl bg-emerald-50/90 border border-emerald-200 space-y-2.5">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-800 font-semibold">
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{submission.propertyLink}</span>
                    </div>
                    <a
                      href={submission.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-all"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>Resend Link on WhatsApp ({COMPANY_DETAILS.phoneDisplay})</span>
                    </a>
                  </div>

                  {/* Navigation Actions */}
                  <div className="max-w-md mx-auto flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onViewSection(
                          submission.posted.category === 'residential'
                            ? 'residential-plots-section'
                            : 'agricultural-land-section'
                        )
                      }
                      className={`w-full sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                        submission.posted.category === 'residential'
                          ? 'bg-[#0B2545] hover:bg-[#133C6D] text-white'
                          : 'bg-[#0D3823] hover:bg-[#072618] text-[#E6C687]'
                      }`}
                    >
                      <span>View Live Listing</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Post Another Property</span>
                    </button>
                  </div>
                </div>
              ) : pendingDraft ? (
                /* Automatic Posting State right after WhatsApp opens */
                <div className="py-6 text-center space-y-5">
                  {error ? (
                    <>
                      <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
                        <AlertCircle className="w-7 h-7" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-xl font-serif-luxury font-bold text-slate-900">
                          Upload Interrupted
                        </h3>
                        <p className="text-xs sm:text-sm text-red-600 max-w-md mx-auto">{error}</p>
                      </div>
                      <div className="max-w-sm mx-auto flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          onClick={() => void executeAutoPublish(pendingDraft)}
                          className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0D3823] text-[#E6C687] font-bold text-xs uppercase tracking-wider cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" />
                          <span>Retry Upload</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingDraft(null);
                            setError(null);
                          }}
                          className="w-full sm:w-auto px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider cursor-pointer"
                        >
                          Back
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                        <Loader2 className="w-8 h-8 animate-spin" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-xl sm:text-2xl font-serif-luxury font-bold text-[#0D3823]">
                          {isPublishing
                            ? 'Publishing Your Property Live...'
                            : 'Send in WhatsApp to Post Automatically'}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                          {isPublishing
                            ? 'Uploading your property photo and details to Nagpur Acres right now...'
                            : `Send the pre-filled message to ${COMPANY_DETAILS.phoneDisplay} in WhatsApp, then return here—your property will post automatically.`}
                        </p>
                      </div>

                      <div className="max-w-sm mx-auto pt-1">
                        <a
                          href={pendingDraft.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-xs transition-colors"
                        >
                          <MessageSquare className="w-4 h-4 shrink-0" />
                          <span>Re-open WhatsApp ({COMPANY_DETAILS.phoneDisplay})</span>
                        </a>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                /* Single Form View */
                <div className="space-y-5">
                  {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* 1. Property Type: Plot or Agricultural Land */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                      1. Property Type <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setCategory('residential')}
                        className={`flex items-center justify-center gap-2.5 p-3.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                          isPlot
                            ? 'bg-[#EFF6FF] border-[#2563EB] text-[#0B2545] shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-blue-300'
                        }`}
                      >
                        <Home
                          className={`w-4 h-4 shrink-0 ${
                            isPlot ? 'text-[#2563EB]' : 'text-slate-400'
                          }`}
                        />
                        <span>Plot</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCategory('agricultural')}
                        className={`flex items-center justify-center gap-2.5 p-3.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                          !isPlot
                            ? 'bg-emerald-50 border-[#0D3823] text-[#0D3823] shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        <Trees
                          className={`w-4 h-4 shrink-0 ${
                            !isPlot ? 'text-[#0D3823]' : 'text-slate-400'
                          }`}
                        />
                        <span>Agricultural Land</span>
                      </button>
                    </div>
                  </div>

                  {/* 2. Upload Property Image */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                      2. Upload Property Image <span className="text-red-500">*</span>
                    </label>
                    <input
                      ref={fileInputRef}
                      id="post-property-image-input"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {imageData ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                        <img
                          src={imageData}
                          alt="Uploaded property preview"
                          className="w-full h-52 object-cover"
                        />
                        <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-600 truncate">
                            {imageFileName || 'Property photo ready'}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                            >
                              Change
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setImageData('');
                                setImageFileName('');
                              }}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                              aria-label="Remove uploaded image"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        className={`p-6 sm:p-8 rounded-xl border-2 border-dashed text-center cursor-pointer transition-all ${
                          isPlot
                            ? 'bg-[#F8FBFF] border-blue-300 hover:border-[#2563EB] hover:bg-blue-50/60'
                            : 'bg-[#F8FAF9] border-emerald-300 hover:border-[#0D3823] hover:bg-emerald-50/50'
                        }`}
                      >
                        {isProcessingImage ? (
                          <div className="flex flex-col items-center gap-2 text-slate-600">
                            <Loader2 className="w-7 h-7 animate-spin text-[#C5A059]" />
                            <span className="text-xs font-semibold">Optimizing image...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                            <div
                              className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                isPlot
                                  ? 'bg-blue-100 text-[#1D4ED8]'
                                  : 'bg-emerald-100 text-[#0D3823]'
                              }`}
                            >
                              <Upload className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-bold text-slate-800">
                              Click to upload or drag &amp; drop property photo
                            </p>
                            <p className="text-xs text-slate-500">
                              JPG, PNG, or WebP — uploaded straight onto the website listing
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 3. Location & 4. Price */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="post-property-location"
                        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                      >
                        <MapPin
                          className={`w-3.5 h-3.5 ${
                            isPlot ? 'text-[#2563EB]' : 'text-[#C5A059]'
                          }`}
                        />
                        <span>3. Location</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="post-property-location"
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder={
                          isPlot ? 'e.g. Arya Nagar, Nagpur' : 'e.g. Wardha Road / Katol Road'
                        }
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="post-property-price"
                        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                      >
                        <IndianRupee
                          className={`w-3.5 h-3.5 ${
                            isPlot ? 'text-[#2563EB]' : 'text-[#C5A059]'
                          }`}
                        />
                        <span>4. Price</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="post-property-price"
                        type="text"
                        required
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder={isPlot ? 'e.g. ₹45 Lakh' : 'e.g. ₹25 Lakh / Acre'}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Optional Area / Size */}
                  <div>
                    <label
                      htmlFor="post-property-area"
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      <Maximize2
                        className={`w-3.5 h-3.5 ${
                          isPlot ? 'text-[#2563EB]' : 'text-[#C5A059]'
                        }`}
                      />
                      <span>Area / Size</span>
                      <span className="text-slate-400 font-normal normal-case">(Optional)</span>
                    </label>
                    <input
                      id="post-property-area"
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder={isPlot ? 'e.g. 1,500 sq. ft.' : 'e.g. 5 Acres'}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                    />
                  </div>

                  {/* 5. Private Seller Name & 6. Contact Number (Sent ONLY to Owner WhatsApp) */}
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Private Owner Details (WhatsApp Only)</span>
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700">
                        Never shown on website
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="post-property-seller-name"
                          className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                        >
                          <User className="w-3.5 h-3.5 text-emerald-600" />
                          <span>5. Your Name</span>
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="post-property-seller-name"
                          type="text"
                          required
                          value={sellerName}
                          onChange={(e) => setSellerName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:border-emerald-600 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="post-property-contact"
                          className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>6. Contact Number</span>
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="post-property-contact"
                          type="tel"
                          required
                          value={contactNumber}
                          onChange={(e) => setContactNumber(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Single Action Button: Opens WhatsApp & Automatically Posts Property */}
                  <a
                    id="submit-post-property-btn"
                    href={whatsappUrl}
                    target={isFormComplete ? '_blank' : undefined}
                    rel={isFormComplete ? 'noopener noreferrer' : undefined}
                    onClick={handleSendAndPostClick}
                    className={`w-full flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer ${
                      isProcessingImage
                        ? 'opacity-60 pointer-events-none bg-emerald-600 text-white'
                        : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>Send Details on WhatsApp &amp; Post Property</span>
                  </a>

                  <p className="text-[11px] text-center text-slate-500">
                    Sends your name, contact number, property details &amp; link on WhatsApp to{' '}
                    <strong>{COMPANY_DETAILS.phoneDisplay}</strong> and automatically posts your
                    property on the website.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
