import React, { useState, useMemo } from 'react';
import {
  Home,
  MapPin,
  ShieldCheck,
  MessageSquare,
  CalendarCheck,
  ArrowUp,
  FileCheck2,
  Building2,
  IndianRupee,
  Maximize2,
  Search,
  RefreshCcw,
  SlidersHorizontal,
  ArrowUpDown,
} from 'lucide-react';
import { Property } from '../types';
import { PropertyCard } from './PropertyCard';
import { COMPANY_DETAILS } from '../data/properties';

interface ResidentialPlotsSectionProps {
  properties: Property[];
  savingPropertyIds?: Record<string, boolean>;
  isActiveTheme?: boolean;
  onBookNow: (property?: Property | null) => void;
  onViewDetails: (property: Property) => void;
  onUploadImage?: (propertyId: string | number, dataUrl: string, fileName?: string) => Promise<void> | void;
  onRemoveImage?: (propertyId: string | number) => Promise<void> | void;
  onDeletePostedProperty?: (propertyId: string) => Promise<void> | void;
  onScrollToAgricultural: () => void;
}

export const ResidentialPlotsSection: React.FC<ResidentialPlotsSectionProps> = ({
  properties,
  savingPropertyIds,
  isActiveTheme = false,
  onBookNow,
  onViewDetails,
  onUploadImage,
  onRemoveImage,
  onDeletePostedProperty,
  onScrollToAgricultural,
}) => {
  const [locationFilter, setLocationFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [areaFilter, setAreaFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-asc' | 'price-desc'>('featured');
  const [searchQuery, setSearchQuery] = useState('');

  const locationOptions = useMemo(() => {
    const unique = Array.from(
      new Set<string>(properties.map((p) => p.location.trim()).filter(Boolean))
    );
    return unique.sort((a, b) => a.localeCompare(b));
  }, [properties]);

  const typeOptions = useMemo(() => {
    const unique = Array.from(
      new Set<string>(properties.map((p) => p.propertyType || p.type).filter(Boolean))
    );
    return unique.sort((a, b) => a.localeCompare(b));
  }, [properties]);

  const hasActiveFilters =
    locationFilter !== 'all' ||
    budgetFilter !== 'all' ||
    areaFilter !== 'all' ||
    typeFilter !== 'all' ||
    sortBy !== 'featured' ||
    Boolean(searchQuery.trim());

  const handleResetFilters = () => {
    setLocationFilter('all');
    setBudgetFilter('all');
    setAreaFilter('all');
    setTypeFilter('all');
    setSortBy('featured');
    setSearchQuery('');
  };

  const filteredProperties = useMemo(() => {
    return properties.filter((prop) => {
      // Location filter
      if (locationFilter !== 'all') {
        if (prop.location.trim().toLowerCase() !== locationFilter.toLowerCase()) return false;
      }

      // Budget filter (Total Price in ₹)
      if (budgetFilter !== 'all') {
        const price = prop.price_value;
        if (budgetFilter === 'under-50l' && price >= 5000000) return false;
        if (budgetFilter === '50l-80l' && (price < 5000000 || price >= 8000000)) return false;
        if (budgetFilter === '80l-1cr' && (price < 8000000 || price > 10000000)) return false;
        if (budgetFilter === '1cr-2cr' && (price <= 10000000 || price > 20000000)) return false;
        if (budgetFilter === 'above-2cr' && price <= 20000000) return false;
      }

      // Area filter (sq. ft.)
      if (areaFilter !== 'all') {
        const sqft = prop.sqft ?? 0;
        if (areaFilter === 'up-to-1000' && sqft > 1000) return false;
        if (areaFilter === '1001-1500' && (sqft <= 1000 || sqft > 1500)) return false;
        if (areaFilter === '1501-2000' && (sqft <= 1500 || sqft > 2000)) return false;
        if (areaFilter === '2001-3000' && (sqft <= 2000 || sqft > 3000)) return false;
        if (areaFilter === 'above-3000' && sqft <= 3000) return false;
      }

      // Property type filter
      if (typeFilter !== 'all') {
        const pType = (prop.propertyType || prop.type || '').toLowerCase();
        if (pType !== typeFilter.toLowerCase()) return false;
      }

      // Keyword search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = prop.name.toLowerCase().includes(q);
        const matchesLocation = prop.location.toLowerCase().includes(q);
        const matchesPrice =
          prop.totalPrice.toLowerCase().includes(q) || prop.ratePerAcre.toLowerCase().includes(q);
        const matchesArea = prop.totalLand.toLowerCase().includes(q);
        const matchesFeature = (prop.specialFeature || '').toLowerCase().includes(q);
        const matchesRoad = (prop.roadAccess || '').toLowerCase().includes(q);
        const matchesFacing = (prop.facing || '').toLowerCase().includes(q);
        const matchesType = (prop.propertyType || prop.type || '').toLowerCase().includes(q);

        if (
          !matchesName &&
          !matchesLocation &&
          !matchesPrice &&
          !matchesArea &&
          !matchesFeature &&
          !matchesRoad &&
          !matchesFacing &&
          !matchesType
        ) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return (a.price_value || 0) - (b.price_value || 0);
      if (sortBy === 'price-desc') return (b.price_value || 0) - (a.price_value || 0);
      if (sortBy === 'newest') {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      }
      return 0;
    });
  }, [properties, locationFilter, budgetFilter, areaFilter, typeFilter, sortBy, searchQuery]);

  const availableCount = properties.filter(
    (p) => p.status !== 'Sold Out' && p.status !== 'Sold'
  ).length;

  const residentialWhatsappUrl = `https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent(
    `Hello ${COMPANY_DETAILS.name}, I am interested in Residential Plots for Sale in Nagpur. Please share currently available sanctioned plots, sizes, and rates.`
  )}`;

  return (
    <section
      id="residential-plots-section"
      className={`py-16 sm:py-24 scroll-mt-28 relative overflow-hidden border-y border-blue-200/80 transition-all duration-700 ease-in-out ${
        isActiveTheme
          ? 'bg-gradient-to-b from-[#EAF2FF] via-[#F2F7FF] to-[#E6F0FD]'
          : 'bg-gradient-to-b from-[#EFF6FF] via-[#F5F9FF] to-[#EDF4FC]'
      }`}
    >
      {/* Subtle architectural blue ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-sky-500/10 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="w-8 h-[2px] bg-[#2563EB]" />
              <span className="text-xs uppercase tracking-widest text-[#1D4ED8] font-bold">
                Nagpur Acres • Sanctioned Residential Layouts
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif-luxury font-bold text-[#0B2545] tracking-tight">
              Residential Plots for Sale
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2.5 max-w-2xl leading-relaxed">
              Clear-title residential plots across Nagpur&apos;s prime residential corridors, vetted
              for NMRDA / RL sanctions, wide internal roads, and immediate registry readiness.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {properties.length > 0 && (
              <span className="text-xs text-slate-600 font-medium">
                Showing{' '}
                <strong className="text-[#0B2545] font-bold">{filteredProperties.length}</strong> of{' '}
                {properties.length} {properties.length === 1 ? 'Plot' : 'Plots'} (
                <strong className="text-[#1D4ED8] font-bold">{availableCount} Available</strong>)
              </span>
            )}
            <button
              type="button"
              onClick={onScrollToAgricultural}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#0B2545] text-[#1E3A8A] hover:text-sky-200 border border-blue-200 hover:border-[#0B2545] text-xs font-bold shadow-xs transition-all duration-300 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Back to Agricultural Land</span>
            </button>
          </div>
        </div>

        {/* Blue-Themed Filter Bar: Location, Budget, Area (sq. ft.) & Search */}
        {properties.length > 0 && (
          <div className="p-4 sm:p-5 mb-8 rounded-2xl bg-white border border-blue-200/90 border-b-4 border-b-[#1D4ED8] shadow-lg shadow-blue-950/5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Location Filter */}
              <div>
                <label
                  htmlFor="res-location-filter"
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B2545] mb-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Location</span>
                </label>
                <select
                  id="res-location-filter"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F0F7FF] border border-blue-200 rounded-xl text-[#0B2545] text-xs sm:text-sm font-medium focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors cursor-pointer"
                >
                  <option value="all">All Locations</option>
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Budget Filter */}
              <div>
                <label
                  htmlFor="res-budget-filter"
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B2545] mb-1.5"
                >
                  <IndianRupee className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Budget</span>
                </label>
                <select
                  id="res-budget-filter"
                  value={budgetFilter}
                  onChange={(e) => setBudgetFilter(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F0F7FF] border border-blue-200 rounded-xl text-[#0B2545] text-xs sm:text-sm font-medium focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors cursor-pointer"
                >
                  <option value="all">All Budgets</option>
                  <option value="under-50l">Under ₹50 Lakh</option>
                  <option value="50l-80l">₹50 Lakh – ₹80 Lakh</option>
                  <option value="80l-1cr">₹80 Lakh – ₹1 Crore</option>
                  <option value="1cr-2cr">₹1 Crore – ₹2 Crore</option>
                  <option value="above-2cr">Above ₹2 Crore</option>
                </select>
              </div>

              {/* Area Filter (sq. ft.) */}
              <div>
                <label
                  htmlFor="res-area-filter"
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B2545] mb-1.5"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Area (sq. ft.)</span>
                </label>
                <select
                  id="res-area-filter"
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F0F7FF] border border-blue-200 rounded-xl text-[#0B2545] text-xs sm:text-sm font-medium focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors cursor-pointer"
                >
                  <option value="all">All Areas (sq. ft.)</option>
                  <option value="up-to-1000">Up to 1,000 sq. ft.</option>
                  <option value="1001-1500">1,001 – 1,500 sq. ft.</option>
                  <option value="1501-2000">1,501 – 2,000 sq. ft.</option>
                  <option value="2001-3000">2,001 – 3,000 sq. ft.</option>
                  <option value="above-3000">Above 3,000 sq. ft.</option>
                </select>
              </div>

              {/* Keyword Search */}
              <div>
                <label
                  htmlFor="res-search-input"
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B2545] mb-1.5"
                >
                  <Search className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Keyword Search</span>
                </label>
                <div className="relative">
                  <input
                    id="res-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Byramji, RL Clear, Road Touch..."
                    className="w-full pl-9 pr-8 py-2.5 bg-[#F0F7FF] border border-blue-200 rounded-xl text-[#0B2545] text-xs sm:text-sm focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
                  />
                  <Search className="w-4 h-4 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                      aria-label="Clear residential search"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-blue-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {typeOptions.length > 1 && (
                  <select
                    aria-label="Filter residential properties by type"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#F0F7FF] border border-blue-200 text-xs font-semibold text-[#0B2545] focus:outline-none focus:border-[#2563EB] cursor-pointer"
                  >
                    <option value="all">All Property Types</option>
                    {typeOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                )}

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F0F7FF] border border-blue-200">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <select
                    aria-label="Sort residential properties"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'featured' | 'newest' | 'price-asc' | 'price-desc')
                    }
                    className="bg-transparent text-xs font-semibold text-[#0B2545] focus:outline-none cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="newest">Sort: Newest</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>

                {hasActiveFilters && (
                  <span className="text-xs text-slate-600">
                    Showing <strong className="text-[#0B2545]">{filteredProperties.length}</strong>{' '}
                    matching {filteredProperties.length === 1 ? 'listing' : 'listings'}
                  </span>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  id="reset-residential-filter-btn"
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-xs font-bold border border-blue-200 transition-colors cursor-pointer"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Residential Plots Grid, Empty Filter State, or Coming-Soon Advisory Card */}
        {properties.length > 0 ? (
          filteredProperties.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredProperties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  themeVariant="residential"
                  isSavingImage={Boolean(savingPropertyIds?.[String(property.id)])}
                  onBookNow={(p) => onBookNow(p)}
                  onViewDetails={onViewDetails}
                  onUploadImage={onUploadImage}
                  onRemoveImage={onRemoveImage}
                  onDeletePostedProperty={onDeletePostedProperty}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-2xl bg-white border border-blue-200 p-8 shadow-sm">
              <SlidersHorizontal className="w-12 h-12 text-[#2563EB] mx-auto mb-4 opacity-70" />
              <h3 className="text-xl font-serif-luxury font-bold text-[#0B2545] mb-2">
                No matching residential plot found
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                Try adjusting your location, budget, or sq. ft. area filters, or reach out to{' '}
                {COMPANY_DETAILS.name} on WhatsApp for tailored plot options.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-6 py-2.5 rounded-xl bg-[#0B2545] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#133C6D] transition-all cursor-pointer"
              >
                View All {properties.length} Residential Plots
              </button>
            </div>
          )
        ) : (
          <div className="rounded-2xl bg-white border border-blue-200/90 border-b-4 border-b-[#1D4ED8] p-6 sm:p-10 shadow-xl shadow-blue-950/5 transition-all duration-500">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B2545] text-[#93C5FD] border border-blue-400/30 text-[11px] font-bold uppercase tracking-wider shadow-xs">
                  <Home className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>Residential Plot Inventory</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-serif-luxury font-bold text-[#0B2545]">
                  Curated Residential Plot Listings in Nagpur
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed">
                  Our verified residential plot listings across Nagpur are currently being updated
                  in this dedicated section. Connect directly with{' '}
                  <strong className="text-[#0B2545]">{COMPANY_DETAILS.name}</strong> to receive
                  private layout maps, current per sq. ft. rates, and site visit slots for available
                  sanctioned residential plots.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#F0F7FF] border border-blue-100 text-xs font-semibold text-[#0B2545]">
                    <FileCheck2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>RL / NMRDA Sanctioned</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#F0F7FF] border border-blue-100 text-xs font-semibold text-[#0B2545]">
                    <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span>Clear NA &amp; 7/12 Title</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#F0F7FF] border border-blue-100 text-xs font-semibold text-[#0B2545]">
                    <MapPin className="w-4 h-4 text-[#0284C7] shrink-0" />
                    <span>Prime Nagpur Corridors</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:w-72">
                <a
                  href={residentialWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:from-[#1E40AF] hover:to-[#0369A1] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/20 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>Inquire on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => onBookNow(null)}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133C6D] text-white border border-blue-400/30 font-bold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4 text-[#93C5FD] shrink-0" />
                  <span>Book Plot Consultation</span>
                </button>
              </div>
            </div>

            {/* Bottom Blue Advisory Strip */}
            <div className="mt-8 pt-5 border-t border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span>
                  Looking for a specific plot size or Nagpur residential corridor? Share your brief
                  directly at <strong className="text-[#0B2545]">{COMPANY_DETAILS.phoneDisplay}</strong>.
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
                Residential Advisory Desk Active
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
