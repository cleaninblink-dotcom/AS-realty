import React, { useState, useEffect, useRef } from 'react';
import { ImagePlus, Upload, Trash2, RefreshCw, Loader2 } from 'lucide-react';
import { compressImageForUpload } from '../lib/image-storage';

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
  onUploadImage,
  onRemoveImage,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isResidential = themeVariant === 'residential';
  const trimmedSrc = (src || '').trim();
  const isMissing = !trimmedSrc;

  useEffect(() => {
    setHasError(false);
    setUploadError(null);
  }, [trimmedSrc]);

  const processSelectedFile = async (file: File) => {
    if (!onUploadImage) return;
    setUploadError(null);
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageForUpload(file);
      setHasError(false);
      await onUploadImage(dataUrl, file.name);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload this image. Please try another photo.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onUploadImage) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!onUploadImage) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleRemoveClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onRemoveImage) return;
    setUploadError(null);
    await onRemoveImage();
  };

  const busy = isProcessing || isSaving;
  const showUploadBox = isMissing || hasError;

  return (
    <div
      className="relative w-full h-full"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onClick={(e) => e.stopPropagation()}
        onChange={handleFileChange}
        className="hidden"
        aria-label={`Upload image for ${alt}`}
      />

      {!showUploadBox ? (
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

          {/* Subtle Change / Remove controls on uploaded image */}
          {onUploadImage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={handleUploadClick}
                disabled={busy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/65 hover:bg-black/85 text-white backdrop-blur-md border border-white/20 text-[11px] font-semibold shadow-md transition-all cursor-pointer disabled:opacity-60"
                title="Change property image"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                <span>{busy ? 'Saving...' : 'Change Photo'}</span>
              </button>

              {onRemoveImage && (
                <button
                  type="button"
                  onClick={handleRemoveClick}
                  disabled={busy}
                  className="p-1.5 rounded-lg bg-black/65 hover:bg-red-600/90 text-white backdrop-blur-md border border-white/20 shadow-md transition-all cursor-pointer disabled:opacity-60"
                  title="Remove property image"
                  aria-label="Remove property image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {isDragging && (
            <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-center justify-center border-2 border-dashed border-white rounded-t-2xl pointer-events-none">
              <div className="px-4 py-2 rounded-xl bg-white/95 text-slate-900 font-bold text-xs flex items-center gap-2 shadow-lg">
                <Upload className="w-4 h-4" />
                <span>Drop to replace photo</span>
              </div>
            </div>
          )}
        </>
      ) : (
        <div
          onClick={handleUploadClick}
          className={`w-full h-full flex flex-col items-center justify-center p-4 sm:p-5 text-center border-b select-none transition-colors ${
            onUploadImage ? 'cursor-pointer' : ''
          } ${
            isDragging
              ? isResidential
                ? 'bg-blue-100/90 border-blue-400'
                : 'bg-emerald-100/80 border-emerald-500'
              : isResidential
                ? 'bg-gradient-to-br from-[#EEF5FF] via-[#F4F8FF] to-[#E6F0FD] border-blue-100 hover:from-[#E5F0FF] hover:to-[#DCEAFE]'
                : 'bg-gradient-to-br from-[#F4F7F5] via-[#EDF2EE] to-[#E5ECE7] border-slate-200/80 hover:from-[#EBF2ED] hover:to-[#E0EAE3]'
          }`}
        >
          <div
            className={`w-full h-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center px-3 py-3 transition-colors ${
              isDragging
                ? isResidential
                  ? 'border-[#2563EB] bg-white/70'
                  : 'border-[#0D3823] bg-white/70'
                : isResidential
                  ? 'border-blue-300/80 bg-white/45'
                  : 'border-[#0D3823]/25 bg-white/45'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-2xl bg-white border shadow-xs flex items-center justify-center mb-2 ${
                isResidential
                  ? 'border-blue-200 text-[#1D4ED8]'
                  : 'border-slate-200 text-[#0D3823]'
              }`}
            >
              {busy ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ImagePlus className="w-5 h-5" />
              )}
            </div>

            <p
              className={`text-xs sm:text-sm font-bold ${
                isResidential ? 'text-[#0B2545]' : 'text-[#0D3823]'
              }`}
            >
              {busy
                ? 'Uploading property photo...'
                : isDragging
                  ? 'Drop image here to upload'
                  : 'Upload Property Photo'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 max-w-[230px]">
              Click or drag &amp; drop a photo to display on this listing
            </p>

            {uploadError && (
              <p className="text-[11px] font-semibold text-red-600 mt-1.5 max-w-[240px]">
                {uploadError}
              </p>
            )}

            {onUploadImage && (
              <button
                type="button"
                onClick={handleUploadClick}
                disabled={busy}
                className={`relative z-20 mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-60 ${
                  isResidential
                    ? 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:from-[#1E40AF] hover:to-[#1D4ED8] text-white'
                    : 'bg-[#0D3823] hover:bg-[#072618] text-[#E6C687]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{busy ? 'Uploading...' : 'Upload Image'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {isSoldOut && (
        <div
          aria-label="Sold Out"
          className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 ${
            showUploadBox ? 'bg-black/10' : 'bg-black/30'
          }`}
        >
          <div
            className={`${
              size === 'modal'
                ? 'px-8 py-2.5 text-xl sm:text-3xl tracking-[0.24em]'
                : 'px-5 py-1.5 text-base sm:text-lg tracking-[0.22em]'
            } ${
              showUploadBox ? 'self-start mt-3' : ''
            } rounded-lg border-[3px] border-red-600 bg-red-700/90 text-white font-cinzel font-extrabold uppercase shadow-2xl -rotate-12 select-none ring-2 ring-white/40`}
          >
            SOLD OUT
          </div>
        </div>
      )}
    </div>
  );
};
