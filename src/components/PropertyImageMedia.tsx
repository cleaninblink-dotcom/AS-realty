import React, { useState, useEffect } from 'react';
import { Trees, Home, Trash2 } from 'lucide-react';

interface PropertyImageMediaProps {
  src?: string;
  alt: string;
  isSoldOut?: boolean;
  size?: 'card' | 'modal';
  themeVariant?: 'agricultural' | 'residential';
  isSaving?: boolean;
  onUploadImage?: (dataUrl: string, fileName?: string) => Promise<void> | void;
  onRemoveImage?: () => Promise<void> | void;
}

export const PropertyImageMedia: React.FC<PropertyImageMediaProps> = ({
  src,
  alt,
  isSoldOut = false,
  size = 'card',
  themeVariant = 'agricultural',
  isSaving = false,
  onRemoveImage,
}) => {
  const [hasError, setHasError] = useState(false);

  const isResidential = themeVariant === 'residential';
  const trimmedSrc = (src || '').trim();
  const isMissing = !trimmedSrc;

  useEffect(() => {
    setHasError(false);
  }, [trimmedSrc]);

  const handleRemoveClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onRemoveImage) return;
    await onRemoveImage();
  };

  const showPlaceholder = isMissing || hasError;

  return (
    <div className="relative w-full h-full">
      {!showPlaceholder ? (
        <>
          <img
            src={trimmedSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
              size === 'card' ? 'group-hover:scale-105' : ''
            } ${isSoldOut ? 'grayscale-[40%] brightness-75' : ''}`}
            loading={size === 'card' ? 'lazy' : 'eager'}
          />

          {/* Optional Remove control on uploaded image */}
          {onRemoveImage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={handleRemoveClick}
                disabled={isSaving}
                className="p-1.5 rounded-lg bg-black/65 hover:bg-red-600/90 text-white backdrop-blur-md border border-white/20 shadow-md transition-all cursor-pointer disabled:opacity-60"
                title="Remove property image"
                aria-label="Remove property image"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div
          className={`w-full h-full flex flex-col items-center justify-center p-5 text-center border-b select-none ${
            isResidential
              ? 'bg-gradient-to-br from-[#0B2545] via-[#133C6D] to-[#1D4ED8] border-blue-200/40'
              : 'bg-gradient-to-br from-[#072618] via-[#0D3823] to-[#14532D] border-emerald-900/30'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-2.5 shadow-sm ${
              isResidential
                ? 'bg-white/10 border-[#93C5FD]/40 text-[#93C5FD]'
                : 'bg-white/10 border-[#C5A059]/45 text-[#E6C687]'
            }`}
          >
            {isResidential ? <Home className="w-6 h-6" /> : <Trees className="w-6 h-6" />}
          </div>
          <span
            className={`font-cinzel text-xs sm:text-sm font-bold tracking-[0.2em] uppercase ${
              isResidential ? 'text-white' : 'text-[#E6C687]'
            }`}
          >
            Nagpur Acres
          </span>
          <span
            className={`text-[11px] font-medium mt-1 ${
              isResidential ? 'text-blue-200' : 'text-emerald-200/85'
            }`}
          >
            {isResidential ? 'Verified Residential Plot' : 'Verified Agricultural Land'}
          </span>
        </div>
      )}

      {isSoldOut && (
        <div
          aria-label="Sold Out"
          className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 ${
            showPlaceholder ? 'bg-black/20' : 'bg-black/30'
          }`}
        >
          <div
            className={`${
              size === 'modal'
                ? 'px-8 py-2.5 text-xl sm:text-3xl tracking-[0.24em]'
                : 'px-5 py-1.5 text-base sm:text-lg tracking-[0.22em]'
            } rounded-lg border-[3px] border-red-600 bg-red-700/90 text-white font-cinzel font-extrabold uppercase shadow-2xl -rotate-12 select-none ring-2 ring-white/40`}
          >
            SOLD OUT
          </div>
        </div>
      )}
    </div>
  );
};
