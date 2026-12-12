import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  MapPin,
  Maximize2,
  Trees,
  ShieldCheck,
  Check,
  MessageSquare,
  Calendar,
  Phone,
  Share2,
  CheckCircle2,
  ExternalLink,
  BedDouble,
  Bath,
  Send,
  AlertCircle,
  Loader2,
  Sparkles,
  Waves,
  Route,
  Layers,
} from 'lucide-react';
import { Property } from '../types';
import { COMPANY_DETAILS, getPropertyWhatsAppUrl } from '../data/properties';
import { PropertyImageMedia } from './PropertyImageMedia';
import { submitCustomerLead, isValidHttpsUrl } from '../lib/firestore-service';

interface PropertyDetailPageProps {
  property: Property | null;
  isSavingImage?: boolean;
  onNavigate: (path: string) => void;
  onBookNow: (property: Property) => void;
  onUploadImage?: (propertyId: string | number, dataUrl: string, fileName?: string) => Promise<void> | void;
  onRemoveImage?: (propertyId: string | number) => Promise<void> | void;
}

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({
  property,
  isSavingImage = false,
  onNavigate,
  onBookNow,
  onUploadImage,
  onRemoveImage,
}) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  // Customer Enquiry Form state
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState(''); // Honeypot anti-spam
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveImageIndex(0);
    setLeadSubmitted(false);
    setLeadError(null);
  }, [property?.id]);

  if (!property) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-lg space-y-4">
          <h1 className="text-2xl font-serif-luxury font-bold text-[#0D3823]">
            Property Not Found
          </h1>
          <p className="text-sm text-slate-600">
            This property listing may have been removed or marked unavailable.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0D3823] text-[#E6C687] font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Listings</span>
          </button>
        </div>
      </div>
    );
  }

  const isResidential = property.category === 'residential';
  const isSoldOut = property.status === 'Sold Out' || property.status === 'Sold';
  const isUrgentSale = property.status === 'Urgent Sale';
  const isLakeTouch = property.specialFeature?.includes('Lake');
  const isHighwayTouch = property.specialFeature?.includes('Highway');
  const isFlexible = property.specialFeature?.includes('Flexible');

  const allImages = Array.from(
    new Set(
      [property.imageUrl || property.heroImage, ...(property.gallery || [])].filter(
        (img): img is string => Boolean(img && img.trim())
      )
    )
  );

  const propertyName = property.name || property.title;
  const whatsappUrl = getPropertyWhatsAppUrl(property);
  const validMapsUrl =
    property.googleMapsUrl && isValidHttpsUrl(property.googleMapsUrl)
      ? property.googleMapsUrl
      : null;

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    setIsSubmittingLead(true);
    try {
      await submitCustomerLead({
        customerName,
        mobileNumber,
        email,
        propertyId: property.id,
        propertyName: `${propertyName} (${property.location})`,
        message: message || `Enquiry regarding ${propertyName} (${property.totalPrice}).`,
        source: 'Property Detail Page',
        honeypot: websiteTrap,
      });
      setLeadSubmitted(true);
      setCustomerName('');
      setMobileNumber('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Unable to submit enquiry. Please try again.');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  return (
    <div
      className={`min-h-screen ${
        isResidential ? 'bg-[#EFF6FF]' : 'bg-[#F8F9FA]'
      } text-slate-900 pb-16`}
    >
      {/* Top Header Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md shadow-xs ${
          isResidential
            ? 'bg-[#0B2545]/95 border-blue-400/30 text-white'
            : 'bg-[#0D3823]/95 border-[#C5A059]/40 text-white'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isResidential
                ? 'bg-white/10 hover:bg-white/20 text-sky-200'
                : 'bg-white/10 hover:bg-white/20 text-[#E6C687]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Properties</span>
          </button>

          <div className="min-w-0 text-center flex-1">
            <p className="font-cinzel text-xs sm:text-sm font-bold tracking-wider truncate">
              NAGPUR ACRES
            </p>
            <p className="text-[11px] text-white/75 truncate">{propertyName}</p>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
          >
            {copiedShare ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-8">
        {/* Hero Media + Summary Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Image + Details */}
          <div className="lg:col-span-8 space-y-6">
            <div
              className={`rounded-2xl bg-white border overflow-hidden shadow-lg ${
                isResidential
                  ? 'border-blue-200 border-b-4 border-b-[#1D4ED8]'
                  : 'border-slate-200 border-b-4 border-b-[#0D3823]'
              }`}
            >
              <div className="relative aspect-[16/10] bg-slate-100">
                <PropertyImageMedia
                  src={allImages[activeImageIndex] || property.imageUrl}
                  alt={propertyName}
                  isSoldOut={isSoldOut}
                  size="modal"
                  themeVariant={isResidential ? 'residential' : 'agricultural'}
                  isSaving={isSavingImage}
                  onUploadImage={
                    onUploadImage
                      ? (dataUrl, fileName) => onUploadImage(property.id, dataUrl, fileName)
                      : undefined
                  }
                  onRemoveImage={onRemoveImage ? () => onRemoveImage(property.id) : undefined}
                />
              </div>

              {allImages.length > 1 && (
                <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 overflow-x-auto">
                  {allImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                        idx === activeImageIndex
                          ? isResidential
                            ? 'border-[#2563EB]'
                            : 'border-[#C5A059]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-5 sm:p-7 space-y-6">
                {/* Badges & Title */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          isResidential
                            ? 'bg-[#0B2545] text-sky-200'
                            : 'bg-[#0D3823] text-[#E6C687]'
                        }`}
                      >
                        {property.propertyType || property.type}
                      </span>
                      {isSoldOut ? (
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-red-600 text-white">
                          Sold Out
                        </span>
                      ) : isUrgentSale ? (
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-600 text-white">
                          Urgent Sale
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          {property.status}
                        </span>
                      )}
                      {property.specialFeature && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          {property.specialFeature}
                        </span>
                      )}
                    </div>

                    <h1
                      className={`text-2xl sm:text-3xl font-serif-luxury font-bold ${
                        isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                      }`}
                    >
                      {propertyName}
                    </h1>

                    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          className={`w-4 h-4 shrink-0 ${
                            isResidential ? 'text-[#2563EB]' : 'text-[#C5A059]'
                          }`}
                        />
                        <span>{property.location}</span>
                      </span>
                      {validMapsUrl && (
                        <a
                          href={validMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                            isResidential
                              ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                              : 'bg-emerald-50 border-emerald-200 text-[#0D3823] hover:bg-emerald-100'
                          }`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open on Google Maps</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right bg-slate-50 sm:bg-transparent p-3 sm:p-0 rounded-xl border sm:border-0 border-slate-200 shrink-0">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                      Total Price
                    </span>
                    <span
                      className={`text-2xl font-serif-luxury font-bold block ${
                        isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                      }`}
                    >
                      {property.totalPrice}
                    </span>
                    {property.ratePerAcre && property.ratePerAcre !== property.totalPrice && (
                      <span className="text-xs font-semibold text-slate-600 block">
                        {property.ratePerAcre}
                      </span>
                    )}
                  </div>
                </div>

                {/* Specifications Grid */}
                <div>
                  <h2
                    className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 ${
                      isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                    }`}
                  >
                    <Sparkles
                      className={`w-3.5 h-3.5 ${
                        isResidential ? 'text-[#2563EB]' : 'text-[#C5A059]'
                      }`}
                    />
                    <span>Property Specifications</span>
                  </h2>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div
                      className={`p-3.5 rounded-xl border ${
                        isResidential
                          ? 'bg-[#F0F7FF] border-blue-100'
                          : 'bg-[#F8F9FA] border-slate-200'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Area / Size
                      </span>
                      <div
                        className={`flex items-center gap-1.5 font-bold text-sm mt-1 ${
                          isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                        }`}
                      >
                        {isResidential ? (
                          <Maximize2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                        ) : isLakeTouch ? (
                          <Waves className="w-4 h-4 text-cyan-600 shrink-0" />
                        ) : isHighwayTouch ? (
                          <Route className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : isFlexible ? (
                          <Layers className="w-4 h-4 text-purple-600 shrink-0" />
                        ) : (
                          <Trees className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span>{property.totalLand}</span>
                      </div>
                    </div>

                    {property.roadAccess && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Road Access
                        </span>
                        <span className="font-semibold text-sm text-slate-800 block mt-1">
                          {property.roadAccess}
                        </span>
                      </div>
                    )}

                    {property.waterSource && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Water Source
                        </span>
                        <span className="font-semibold text-sm text-emerald-700 block mt-1">
                          {property.waterSource}
                        </span>
                      </div>
                    )}

                    {property.facing && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Facing
                        </span>
                        <span className="font-semibold text-sm text-slate-800 block mt-1">
                          {property.facing}
                        </span>
                      </div>
                    )}

                    {property.dimensions && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Dimensions
                        </span>
                        <span className="font-semibold text-sm text-slate-800 block mt-1">
                          {property.dimensions}
                        </span>
                      </div>
                    )}

                    {typeof property.bedrooms === 'number' && property.bedrooms > 0 && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Bedrooms
                        </span>
                        <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 mt-1">
                          <BedDouble className="w-4 h-4 text-[#2563EB]" />
                          <span>{property.bedrooms} BHK</span>
                        </div>
                      </div>
                    )}

                    {typeof property.bathrooms === 'number' && property.bathrooms > 0 && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Bathrooms
                        </span>
                        <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 mt-1">
                          <Bath className="w-4 h-4 text-[#2563EB]" />
                          <span>{property.bathrooms} Baths</span>
                        </div>
                      </div>
                    )}

                    {property.distanceKm !== undefined && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Distance from Nagpur
                        </span>
                        <span className="font-semibold text-sm text-[#0D3823] block mt-1">
                          {property.distanceKm} KM
                        </span>
                      </div>
                    )}

                    {property.suitableFor && (
                      <div
                        className={`p-3.5 rounded-xl border ${
                          isResidential
                            ? 'bg-[#F0F7FF] border-blue-100'
                            : 'bg-[#F8F9FA] border-slate-200'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          Suitable For
                        </span>
                        <span className="font-semibold text-sm text-slate-800 block mt-1">
                          {property.suitableFor}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Clear Title Verification Banner */}
                {!isResidential && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-600 text-white shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="font-bold text-[#0D3823] block text-sm">
                          Verified Revenue Land Title (7/12 &amp; 8A Clear)
                        </span>
                        <span className="text-slate-600 text-[11px]">
                          Audited by {COMPANY_DETAILS.name}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-emerald-800 bg-white border border-emerald-300 px-3 py-1 rounded-full font-bold text-[11px] self-start sm:self-auto">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Clear Legal Title
                    </span>
                  </div>
                )}

                {/* Description */}
                {property.description && (
                  <div>
                    <h3
                      className={`text-xs font-bold uppercase tracking-wider mb-2 ${
                        isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                      }`}
                    >
                      Property Overview
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {property.description}
                    </p>
                  </div>
                )}

                {/* Features */}
                {property.features && property.features.length > 0 && (
                  <div>
                    <h3
                      className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${
                        isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                      }`}
                    >
                      Key Highlights
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {property.features.map((feat, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isResidential ? 'bg-[#2563EB]' : 'bg-[#C5A059]'
                            }`}
                          />
                          <span className="font-medium">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Customer Enquiry Form & Direct Connect */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div
              className={`rounded-2xl bg-white border shadow-lg p-5 sm:p-6 space-y-4 ${
                isResidential
                  ? 'border-blue-200 border-b-4 border-b-[#1D4ED8]'
                  : 'border-slate-200 border-b-4 border-b-[#0D3823]'
              }`}
            >
              <div>
                <h2
                  className={`text-lg font-serif-luxury font-bold ${
                    isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                  }`}
                >
                  Enquire About This Property
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Leave your contact details and our Nagpur Acres advisory desk will call you back.
                </p>
              </div>

              {leadSubmitted ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h3 className="text-sm font-bold text-emerald-900">
                    Enquiry Received!
                  </h3>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Thank you. Your enquiry for <strong>{propertyName}</strong> has been saved and
                    our team will reach out shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setLeadSubmitted(false)}
                    className="text-xs font-bold text-[#0D3823] underline cursor-pointer"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-3">
                  {/* Anti-spam honeypot field (hidden from real users) */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteTrap}
                    onChange={(e) => setWebsiteTrap(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  {leadError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{leadError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Message
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Preferred visit timing or questions..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:bg-white focus:border-[#0D3823] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingLead || isSoldOut}
                    className={`w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isResidential
                        ? 'bg-gradient-to-r from-[#0B2545] to-[#1D4ED8] text-white hover:brightness-110'
                        : 'bg-[#0D3823] text-[#E6C687] hover:bg-[#072618]'
                    }`}
                  >
                    {isSubmittingLead ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{isSoldOut ? 'Property Sold Out' : 'Submit Enquiry'}</span>
                  </button>
                </form>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-all"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp ({COMPANY_DETAILS.phoneDisplay})</span>
                </a>

                {!isSoldOut && (
                  <button
                    type="button"
                    onClick={() => onBookNow(property)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#E6C687] text-[#0D3823] font-bold text-xs uppercase tracking-wider shadow-xs cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Schedule Site Visit</span>
                  </button>
                )}

                <a
                  href={`tel:${COMPANY_DETAILS.phoneDisplay.replace(/\s+/g, '')}`}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:text-[#0D3823] font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {COMPANY_DETAILS.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
