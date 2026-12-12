import React from 'react';
import {
  MapPin,
  CalendarCheck,
  Eye,
  MessageSquare,
  Trees,
  Waves,
  Route,
  Layers,
  Sparkles,
  ShieldCheck,
  Maximize2,
  IndianRupee,
  Flame,
  Trash2,
} from 'lucide-react';
import { Property } from '../types';
import { getPropertyWhatsAppUrl, COMPANY_DETAILS } from '../data/properties';
import { PropertyImageMedia } from './PropertyImageMedia';

interface PropertyCardProps {
  property: Property;
  themeVariant?: 'agricultural' | 'residential';
  isSavingImage?: boolean;
  onBookNow: (property: Property) => void;
  onViewDetails: (property: Property) => void;
  onUploadImage?: (propertyId: string | number, dataUrl: string, fileName?: string) => Promise<void> | void;
  onRemoveImage?: (propertyId: string | number) => Promise<void> | void;
  onDeletePostedProperty?: (propertyId: string) => Promise<void> | void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  themeVariant = 'agricultural',
  isSavingImage = false,
  onBookNow,
  onViewDetails,
  onUploadImage,
  onRemoveImage,
  onDeletePostedProperty,
}) => {
  const isPostedProperty = String(property.id).startsWith('post_');
  const isResidential = themeVariant === 'residential';
  const isLakeTouch = property.specialFeature?.includes('Lake');
  const isHighwayTouch = property.specialFeature?.includes('Highway');
  const isFlexible = property.specialFeature?.includes('Flexible');
  const isSoldOut = property.status === 'Sold Out' || property.status === 'Sold';
  const isUrgentSale = property.status === 'Urgent Sale';
  const isHotProperty = !isSoldOut && (isUrgentSale || Boolean(property.isFeatured));

  return (
    <div
      id={`property-card-${property.id}`}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${property.name}`}
      onClick={() => onViewDetails(property)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewDetails(property);
        }
      }}
      className={`group relative flex flex-col bg-white border border-b-4 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer active:scale-[0.99] focus:outline-none ${
        isResidential
          ? 'border-blue-200/90 focus:ring-2 focus:ring-[#2563EB]'
          : 'border-slate-200 focus:ring-2 focus:ring-[#C5A059]'
      } ${
        isSoldOut
          ? 'border-b-red-700 hover:border-b-red-600'
          : isResidential
            ? 'border-b-[#1D4ED8] hover:border-b-[#0284C7]'
            : 'border-b-[#0D3823] hover:border-b-[#C5A059]'
      }`}
    >
      {/* Property Image Container */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <PropertyImageMedia
          src={property.imageUrl || property.heroImage}
          alt={property.title}
          isSoldOut={isSoldOut}
          size="card"
          themeVariant={themeVariant}
          isSaving={isSavingImage}
          onUploadImage={
            onUploadImage
              ? (dataUrl, fileName) => onUploadImage(property.id, dataUrl, fileName)
              : undefined
          }
          onRemoveImage={onRemoveImage ? () => onRemoveImage(property.id) : undefined}
        />
        {isPostedProperty && onDeletePostedProperty && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void onDeletePostedProperty(String(property.id));
            }}
            className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600/95 hover:bg-red-700 text-white text-[11px] font-bold shadow-md transition-colors cursor-pointer"
            title="Remove this posted listing"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Header row: Property Name & Status & Type */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h3
                className={`text-lg sm:text-xl font-serif-luxury font-bold transition-colors leading-snug ${
                  isResidential
                    ? 'text-[#0B2545] group-hover:text-[#2563EB]'
                    : 'text-[#0D3823] group-hover:text-[#C5A059]'
                }`}
              >
                {property.name}
              </h3>
              {isHotProperty && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-orange-600 to-red-600 text-white border border-red-700/60 shadow-xs shrink-0">
                  <Flame className="w-3 h-3 fill-amber-200 text-amber-100" />
                  Hot
                </span>
              )}
              {isSoldOut ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white border border-red-700 shadow-xs shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  Sold Out
                </span>
              ) : isUrgentSale ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-600 text-white border border-amber-700 shadow-xs shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  Urgent Sale
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {property.status}
                </span>
              )}
            </div>
            <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold border border-slate-200 shrink-0">
              {property.type}
            </span>
          </div>

          {/* Rate / Price & Special Feature Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div
              className={`text-lg sm:text-xl font-serif-luxury font-bold ${
                isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
              }`}
            >
              {property.ratePerAcre}
            </div>
            {property.specialFeature && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  isResidential
                    ? 'bg-blue-50 text-[#1E3A8A] border-blue-200'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {property.specialFeature}
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
            {property.subtitle}
          </p>

          {/* Exact 4-Box Key Specification Matrix */}
          <div
            className={`grid grid-cols-2 gap-2.5 p-3 rounded-xl border text-xs text-slate-700 mb-4 ${
              isResidential
                ? 'bg-[#F0F7FF] border-blue-100'
                : 'bg-[#F8F9FA] border-slate-200'
            }`}
          >
            {/* 1. Total Land / Plot Area */}
            <div className="p-2 rounded-lg bg-white border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                {isResidential ? 'Plot Area' : 'Total Land'}
              </span>
              <div
                className={`flex items-center gap-1.5 font-bold text-sm mt-0.5 ${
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
                <span className="truncate">{property.totalLand}</span>
              </div>
            </div>

            {/* 2. Total Price */}
            <div className="p-2 rounded-lg bg-white border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Total Price
              </span>
              <div
                className={`flex items-center gap-1 font-serif-luxury font-bold text-sm sm:text-base mt-0.5 ${
                  isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                }`}
              >
                <IndianRupee
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isResidential ? 'text-[#2563EB]' : 'text-[#C5A059]'
                  }`}
                />
                <span className="truncate">{property.totalPrice}</span>
              </div>
            </div>

            {/* 3. Road Access / Plot Highlight */}
            <div className="p-2 rounded-lg bg-white border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500 block truncate">
                {isResidential
                  ? property.dimensions
                    ? 'Dimensions / Facing'
                    : property.roadAccess
                      ? 'Road Access'
                      : property.specialFeature
                        ? 'Highlight'
                        : 'Plot Type'
                  : 'Road Access'}
              </span>
              <span className="font-semibold text-xs text-slate-800 block truncate mt-0.5">
                {isResidential
                  ? property.dimensions
                    ? `${property.dimensions}${property.facing ? ` • ${property.facing}` : ''}`
                    : property.roadAccess || property.specialFeature || property.type
                  : property.roadAccess || 'Direct Road'}
              </span>
            </div>

            {/* 4. Location (Residential) or Distance from Nagpur (Agricultural) */}
            <div className="p-2 rounded-lg bg-white border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500 block truncate">
                {isResidential ? 'Location' : 'Distance from Nagpur'}
              </span>
              <div
                className={`flex items-center gap-1.5 font-bold text-xs sm:text-sm mt-0.5 ${
                  isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
                }`}
              >
                <MapPin
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isResidential ? 'text-[#2563EB]' : 'text-[#C5A059]'
                  }`}
                />
                <span className="truncate">
                  {isResidential
                    ? property.location
                    : property.distanceKm !== undefined
                      ? `${property.distanceKm} KM from Nagpur`
                      : property.location}
                </span>
              </div>
            </div>
          </div>

          {/* Quick bullet points */}
          <div className="space-y-1 mb-4 text-xs text-slate-600">
            {property.features?.slice(0, 2).map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isResidential ? 'bg-[#2563EB]' : 'bg-[#C5A059]'
                  }`}
                />
                <span className="truncate">{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Row */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
          {/* Direct WhatsApp Inquiry */}
          <a
            href={getPropertyWhatsAppUrl(property)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-white font-bold text-xs shadow-sm transition-all cursor-pointer ${
              isResidential
                ? 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
            title="Chat with Nagpur Acres on WhatsApp"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>{isSoldOut ? 'Ask Similar' : 'WhatsApp'}</span>
          </a>

          {/* Schedule Site Visit / Sold Out State */}
          {isSoldOut ? (
            <button
              id={`book-now-button-${property.id}`}
              type="button"
              disabled
              onClick={(e) => e.stopPropagation()}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold text-xs uppercase tracking-wider cursor-not-allowed"
            >
              <span>Sold Out</span>
            </button>
          ) : (
            <button
              id={`book-now-button-${property.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBookNow(property);
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer ${
                isResidential
                  ? 'bg-[#0B2545] hover:bg-[#133C6D] text-white'
                  : 'bg-gradient-to-r from-[#C5A059] via-[#D4AF37] to-[#E6C687] hover:from-[#B8924B] hover:to-[#D9B97A] text-[#0D3823]'
              }`}
            >
              <CalendarCheck className={`w-4 h-4 shrink-0 ${isResidential ? 'text-[#93C5FD]' : 'text-[#0D3823]'}`} />
              <span>Book Visit</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
