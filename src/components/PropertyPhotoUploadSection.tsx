import React, { useState, useRef } from 'react';
import {
  Upload,
  ImagePlus,
  CheckCircle2,
  Loader2,
  ArrowDown,
  Trash2,
  Camera,
  AlertCircle,
} from 'lucide-react';
import { Property } from '../types';
import { compressImageForUpload } from '../lib/image-storage';

interface PropertyPhotoUploadSectionProps {
  agriculturalProperties: Property[];
  residentialProperties: Property[];
  uploadedImages: Record<string, string>;
  savingPropertyIds: Record<string, boolean>;
  activeTheme: 'agricultural' | 'residential';
  onUploadImage: (propertyId: string | number, dataUrl: string, fileName?: string) => Promise<void>;
  onRemoveImage: (propertyId: string | number) => Promise<void>;
}

export const PropertyPhotoUploadSection: React.FC<PropertyPhotoUploadSectionProps> = ({
  agriculturalProperties,
  residentialProperties,
  uploadedImages,
  savingPropertyIds,
  activeTheme,
  onUploadImage,
  onRemoveImage,
}) => {
  const allProperties = [...agriculturalProperties, ...residentialProperties];
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    allProperties[0] ? String(allProperties[0].id) : ''
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    propertyId?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isBlueTheme = activeTheme === 'residential';
  const selectedProperty = allProperties.find((p) => String(p.id) === selectedPropertyId) || null;
  const currentPreviewUrl = selectedPropertyId ? uploadedImages[selectedPropertyId] || '' : '';
  const isSavingSelected = Boolean(selectedPropertyId && savingPropertyIds[selectedPropertyId]);
  const busy = isProcessing || isSavingSelected;

  const uploadedCount = allProperties.filter((p) => Boolean(uploadedImages[String(p.id)])).length;

  const handleFile = async (file: File) => {
    if (!selectedProperty) return;
    setStatusMessage(null);
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageForUpload(file);
      await onUploadImage(selectedProperty.id, dataUrl, file.name);
      setStatusMessage({
        type: 'success',
        text: `Photo uploaded for ${selectedProperty.name}. It is now live on the listing.`,
        propertyId: String(selectedProperty.id),
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Failed to upload image. Please try another JPG, PNG, or WebP photo.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await handleFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await handleFile(file);
  };

  const handleScrollToPropertyCard = (propertyId: string) => {
    const el = document.getElementById(`property-card-${propertyId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section
      id="upload-photos-section"
      className="pt-36 sm:pt-40 lg:pt-32 pb-6 bg-[#F8F9FA] relative scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`rounded-2xl bg-white border border-b-4 p-5 sm:p-6 shadow-lg transition-colors duration-500 ${
            isBlueTheme
              ? 'border-blue-200 border-b-[#1D4ED8]'
              : 'border-slate-200 border-b-[#0D3823]'
          }`}
        >
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                  isBlueTheme
                    ? 'bg-[#0B2545] text-[#93C5FD]'
                    : 'bg-[#0D3823] text-[#E6C687]'
                }`}
              >
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h2
                  className={`text-lg sm:text-xl font-serif-luxury font-bold ${
                    isBlueTheme ? 'text-[#0B2545]' : 'text-[#0D3823]'
                  }`}
                >
                  Upload Property Images
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Choose any property below or upload directly on any property card — uploaded photos appear immediately on the listing.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  isBlueTheme
                    ? 'bg-blue-50 text-[#1E3A8A] border-blue-200'
                    : 'bg-emerald-50 text-[#0D3823] border-emerald-200'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>
                  {uploadedCount} / {allProperties.length} Photos Uploaded
                </span>
              </span>
            </div>
          </div>

          {/* Upload Controls Grid */}
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Step 1: Select Property */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              <div>
                <label
                  htmlFor="upload-property-selector"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  1. Select Property Listing
                </label>
                <select
                  id="upload-property-selector"
                  value={selectedPropertyId}
                  onChange={(e) => {
                    setSelectedPropertyId(e.target.value);
                    setStatusMessage(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-300 text-slate-800 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#C5A059] focus:bg-white cursor-pointer"
                >
                  <optgroup label={`Agricultural Land (${agriculturalProperties.length})`}>
                    {agriculturalProperties.map((prop) => {
                      const hasImg = Boolean(uploadedImages[String(prop.id)]);
                      return (
                        <option key={prop.id} value={String(prop.id)}>
                          {hasImg ? '✓ ' : ''}#{prop.propertyNumber} — {prop.name} ({prop.totalLand} • {prop.totalPrice})
                        </option>
                      );
                    })}
                  </optgroup>
                  <optgroup label={`Residential Plots (${residentialProperties.length})`}>
                    {residentialProperties.map((prop) => {
                      const hasImg = Boolean(uploadedImages[String(prop.id)]);
                      return (
                        <option key={prop.id} value={String(prop.id)}>
                          {hasImg ? '✓ ' : ''}#{prop.propertyNumber} — {prop.name} ({prop.totalLand} • {prop.totalPrice})
                        </option>
                      );
                    })}
                  </optgroup>
                </select>
              </div>

              {selectedProperty && (
                <div className="p-3 rounded-xl bg-[#F8F9FA] border border-slate-200 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#0D3823] truncate">{selectedProperty.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {selectedProperty.location} • {selectedProperty.totalLand} • {selectedProperty.totalPrice}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleScrollToPropertyCard(String(selectedProperty.id))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0D3823] text-[#0D3823] font-semibold text-[11px] shrink-0 cursor-pointer transition-colors"
                  >
                    <span>View Card</span>
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Step 2: Dropzone & Instant Preview */}
            <div className="lg:col-span-7 flex flex-col sm:flex-row gap-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 rounded-xl border-2 border-dashed p-4 flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#0D3823] bg-emerald-50/80'
                    : 'border-slate-300 bg-[#F8F9FA] hover:border-[#0D3823]/60 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="global-property-image-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                <div className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#0D3823] shrink-0">
                    {busy ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0D3823]">
                      {busy
                        ? 'Uploading & saving image...'
                        : currentPreviewUrl
                          ? 'Replace photo for selected property'
                          : 'Click or drag & drop photo here'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      JPG, PNG, or WebP — auto-optimized for fast loading
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy || !selectedProperty}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] font-bold text-xs uppercase tracking-wider shadow-sm transition-all shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Uploading...' : currentPreviewUrl ? 'Change Photo' : 'Choose Image'}
                </button>
              </div>

              {/* Current Uploaded Preview Thumbnail */}
              {currentPreviewUrl && selectedProperty && (
                <div className="relative w-full sm:w-36 h-28 sm:h-auto rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                  <img
                    src={currentPreviewUrl}
                    alt={selectedProperty.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setStatusMessage(null);
                      await onRemoveImage(selectedProperty.id);
                    }}
                    className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-black/70 hover:bg-red-600 text-white transition-colors cursor-pointer"
                    title="Remove uploaded image"
                    aria-label="Remove uploaded image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold">
                    Live
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Feedback Banner */}
          {statusMessage && (
            <div
              className={`mt-3.5 px-3.5 py-2.5 rounded-xl text-xs font-medium flex flex-wrap items-center justify-between gap-2 border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
              {statusMessage.type === 'success' && statusMessage.propertyId && (
                <button
                  type="button"
                  onClick={() => handleScrollToPropertyCard(statusMessage.propertyId!)}
                  className="font-bold text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
                >
                  Jump to Listing →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
