import React, { useState, useEffect, useRef } from 'react';
import { ImageOff, ImagePlus, Upload } from 'lucide-react';

interface PropertyImageMediaProps {
  src?: string;
  alt: string;
  isSoldOut?: boolean;
  size?: 'card' | 'modal';
  onUploadImage?: (dataUrl: string) => void;
}

function compressImageFile(file: File, maxDimension = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawDataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const PropertyImageMedia: React.FC<PropertyImageMediaProps> = ({
  src,
  alt,
  isSoldOut = false,
  size = 'card',
  onUploadImage,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const trimmedSrc = (src || '').trim();
  const isMissing = !trimmedSrc;

  useEffect(() => {
    setHasError(false);
  }, [trimmedSrc]);

  const handleUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (!file || !onUploadImage) return;
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageFile(file);
      setHasError(false);
      onUploadImage(dataUrl);
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  const showPlaceholder = isMissing || hasError;

  return (
    <div className="relative w-full h-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onClick={(e) => e.stopPropagation()}
        onChange={handleFileChange}
        className="hidden"
        aria-label={`Upload image for ${alt}`}
      />

      {!showPlaceholder ? (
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
      ) : (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full h-full bg-gradient-to-br from-[#F4F7F5] via-[#EDF2EE] to-[#E5ECE7] flex flex-col items-center justify-center p-5 text-center border-b border-slate-200/80 select-none"
        >
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center text-[#0D3823]/70 mb-2.5">
            {hasError ? (
              <ImageOff className="w-6 h-6 text-amber-700" />
            ) : (
              <ImagePlus className="w-6 h-6 text-[#0D3823]" />
            )}
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#0D3823]">
            {hasError ? 'Image failed to load' : 'Property image not provided'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 max-w-[230px]">
            {hasError
              ? 'Upload the correct photo to display here.'
              : 'Upload a verified site photo for this listing.'}
          </p>
          {onUploadImage && (
            <button
              type="button"
              onClick={handleUploadClick}
              disabled={isProcessing}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isProcessing ? 'Uploading...' : 'Upload Image'}</span>
            </button>
          )}
        </div>
      )}

      {isSoldOut && (
        <div
          aria-label="Sold Out"
          className="absolute inset-0 bg-black/30 flex items-center justify-center pointer-events-none z-10"
        >
          <div
            className={`${
              size === 'modal'
                ? 'px-8 py-2.5 text-xl sm:text-3xl tracking-[0.24em]'
                : 'px-6 py-2 text-lg sm:text-xl tracking-[0.22em]'
            } rounded-lg border-[3px] border-red-600 bg-red-700/90 text-white font-cinzel font-extrabold uppercase shadow-2xl -rotate-12 select-none ring-2 ring-white/40`}
          >
            SOLD OUT
          </div>
        </div>
      )}
    </div>
  );
};
