import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  IndianRupee,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
  Trees,
} from 'lucide-react';
import { Property } from '../types';
import { COMPANY_DETAILS } from '../data/properties';
import { fetchSubmittedPropertyImages } from '../lib/firestore-service';
import { PropertyImageMedia } from './PropertyImageMedia';

interface PropertyDetailPageProps {
  property: Property | null;
  loading?: boolean;
  onBack: () => void;
  onBookNow: (property: Property) => void;
}

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({
  property,
  loading = false,
  onBack,
  onBookNow,
}) => {
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [property?.id]);

  useEffect(() => {
    if (!property) return;

    const baseImages = Array.from(
      new Set(
        [property.imageUrl || property.heroImage, ...(property.gallery || [])].filter(
          (img): img is string => Boolean(img && img.trim())
        )
      )
    );
    setGalleryImages(baseImages);
    setActiveIndex(0);

    if (property.isUserSubmitted && typeof property.id === 'string') {
      let cancelled = false;
      fetchSubmittedPropertyImages(property.id).then((fetched) => {
        if (!cancelled && fetched.length > 0) {
          setGalleryImages(fetched);
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [property]);

  useEffect(() => {
    if (!property) return;
    const prevTitle = document.title;
    const displayId = property.propertyCode || property.propertyNumber;
    document.title = `${property.name} (${displayId}) | Nagpur Acres`;
    return () => {
      document.title = prevTitle;
    };
  }, [property]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#C5A059] border-t-[#0D3823] animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#0D3823]">Loading property details...</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 border-b-4 border-b-[#0D3823] p-8 text-center shadow-lg space-y-4">
          <h1 className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#0D3823]">
            Property Listing Not Found
          </h1>
          <p className="text-sm text-slate-600">
            This property listing may have been unpublished, sold, or moved. Browse all verified
            Nagpur Acres listings below.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Nagpur Acres</span>
          </button>
        </div>
      </div>
    );
  }

  const isResidential = property.category === 'residential';
  const isSoldOut = property.status === 'Sold Out' || property.status === 'Sold';
  const displayPropertyId = property.propertyCode || property.propertyNumber;
  const categoryLabel =
    property.type || (isResidential ? 'Residential Plot' : 'Agriculture Land');
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const contactWhatsappUrl = `https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent(
    `Hello ${COMPANY_DETAILS.name}, I am interested in Property ID ${displayPropertyId} (${categoryLabel}) at ${property.location}, Area: ${property.totalLand}, Price: ${property.totalPrice}. Link: ${currentUrl}`
  )}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className={`min-h-screen pb-16 ${
        isResidential ? 'bg-[#EFF6FF]' : 'bg-[#F8F9FA]'
      } text-[#0F172A]`}
    >
      {/* Top Sticky Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isResidential
            ? 'bg-[#0B2545]/95 border-[#60A5FA]/30'
            : 'bg-[#0D3823]/95 border-[#C5A059]/30'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Properties</span>
          </button>

          <div className="text-center min-w-0">
            <span className="font-cinzel text-sm sm:text-base font-bold tracking-widest text-white block truncate">
              NAGPUR{' '}
              <span className={isResidential ? 'text-[#60A5FA]' : 'text-[#E6C687]'}>ACRES</span>
            </span>
            <span className="text-[11px] text-slate-300 font-mono">
              Property ID: {displayPropertyId}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Share Link</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Main Gallery + Summary Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
          {/* Image Carousel */}
          <div className="relative bg-slate-100 aspect-[16/10] sm:aspect-[21/9] overflow-hidden">
            <PropertyImageMedia
              src={galleryImages[activeIndex] || property.imageUrl}
              alt={`${property.name} - Photo ${activeIndex + 1}`}
              isSoldOut={isSoldOut}
              size="modal"
            />

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/85 text-white transition-all cursor-pointer z-10"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % galleryImages.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/85 text-white transition-all cursor-pointer z-10"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {galleryImages.length > 1 && (
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5 overflow-x-auto">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    idx === activeIndex
                      ? isResidential
                        ? 'border-[#2563EB] ring-2 ring-blue-300'
                        : 'border-[#C5A059] ring-2 ring-amber-200'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Core Public Property Details */}
          <div className="p-5 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                      isResidential
                        ? 'bg-[#0B2545] text-[#93C5FD]'
                        : 'bg-[#0D3823] text-[#E6C687]'
                    }`}
                  >
                    {isResidential ? <Home className="w-3.5 h-3.5" /> : <Trees className="w-3.5 h-3.5" />}
                    <span>{categoryLabel}</span>
                  </span>

                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
                    Property ID: {displayPropertyId}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      isSoldOut
                        ? 'bg-red-100 text-red-700 border border-red-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {property.status}
                  </span>
                </div>

                <h1
                  className={`text-2xl sm:text-4xl font-serif-luxury font-bold ${
                    isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                  }`}
                >
                  {property.title || property.name}
                </h1>

                <p className="flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      isResidential ? 'text-[#2563EB]' : 'text-[#C5A059]'
                    }`}
                  />
                  <span>{property.location}</span>
                </p>
              </div>

              <div className="bg-[#F8F9FA] border border-slate-200 rounded-2xl p-4 sm:min-w-[220px] md:text-right">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                  Total Property Price
                </span>
                <span
                  className={`text-2xl sm:text-3xl font-serif-luxury font-bold block ${
                    isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                  }`}
                >
                  {property.totalPrice}
                </span>
                <span className="text-xs text-slate-600 font-medium block mt-0.5">
                  Area: {property.totalLand}
                </span>
              </div>
            </div>

            {/* Key Specifications Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-xl bg-[#F8F9FA] border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Category
                </span>
                <span className="font-bold text-sm text-slate-900 mt-1 block">{categoryLabel}</span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Area
                </span>
                <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 mt-1">
                  <Maximize2
                    className={`w-4 h-4 shrink-0 ${
                      isResidential ? 'text-[#2563EB]' : 'text-[#0D3823]'
                    }`}
                  />
                  <span>{property.totalLand}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Total Price
                </span>
                <div className="flex items-center gap-1 font-bold text-sm text-slate-900 mt-1">
                  <IndianRupee
                    className={`w-4 h-4 shrink-0 ${
                      isResidential ? 'text-[#2563EB]' : 'text-[#C5A059]'
                    }`}
                  />
                  <span>{property.totalPrice}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Property ID
                </span>
                <span className="font-mono font-bold text-sm text-slate-900 mt-1 block">
                  {displayPropertyId}
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0D3823] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C5A059]" />
                <span>Property Description</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {property.description ||
                  `${categoryLabel} located at ${property.location} with total area of ${property.totalLand}. Contact ${COMPANY_DETAILS.name} for site inspection and complete documentation support.`}
              </p>
            </div>

            {/* Verified Privacy & Direct Contact Nagpur Acres CTA */}
            <div
              className={`p-5 sm:p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 text-white ${
                isResidential
                  ? 'bg-[#0B2545] border-blue-400/30'
                  : 'bg-[#0D3823] border-[#C5A059]/40'
              }`}
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E6C687]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verified Nagpur Acres Advisory</span>
                </div>
                <h3 className="text-xl font-serif-luxury font-bold">
                  Interested in Property {displayPropertyId}?
                </h3>
                <p className="text-xs sm:text-sm text-slate-200">
                  Connect directly with Nagpur Acres on WhatsApp ({COMPANY_DETAILS.phoneDisplay}) to
                  arrange a site visit or verify land papers.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                <a
                  id="property-detail-contact-nagpur-acres"
                  href={contactWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-all"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Contact Nagpur Acres</span>
                </a>

                {!isSoldOut && (
                  <button
                    type="button"
                    onClick={() => onBookNow(property)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#E6C687] text-[#0D3823] font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Schedule Visit</span>
                  </button>
                )}

                <a
                  href={`tel:${COMPANY_DETAILS.phoneDisplay.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs uppercase tracking-wider"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call</span>
                </a>
              </div>
            </div>

            {/* Extra Highlights if present */}
            {property.features && property.features.length > 0 && (
              <div className="pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                  Property Highlights
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {property.features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-3 rounded-xl bg-[#F8F9FA] border border-slate-200 text-xs font-medium text-slate-700"
                    >
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
