import React, { useState, useMemo } from 'react';
import { Property } from '../types';
import { PropertyCard } from './PropertyCard';
import { COMPANY_DETAILS } from '../data/properties';
import {
  SlidersHorizontal,
  MapPin,
  IndianRupee,
  Search,
  RefreshCcw,
  Sparkles,
  Waves,
  Route,
  Layers,
  Trees,
  ArrowUpDown,
} from 'lucide-react';

interface PropertyGridProps {
  properties: Property[];
  savingPropertyIds?: Record<string, boolean>;
  onBookNow: (property: Property) => void;
  onViewDetails: (property: Property) => void;
  onUploadImage?: (propertyId: string | number, dataUrl: string, fileName?: string) => Promise<void> | void;
  onRemoveImage?: (propertyId: string | number) => Promise<void> | void;
  onDeletePostedProperty?: (propertyId: string) => Promise<void> | void;
}

function normalizeAgriLocation(loc: string): string {
  return loc.replace(/\s*\(.*?\)\s*/g, '').trim();
}

export const PropertyGrid: React.FC<PropertyGridProps> = ({
  properties,
  savingPropertyIds,
  onBookNow,
  onViewDetails,
  onUploadImage,
  onRemoveImage,
  onDeletePostedProperty,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'highway' | 'water' | 'tar' | 'near'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [areaFilter, setAreaFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-asc' | 'price-desc'>('featured');

  const locationOptions = useMemo(() => {
    const unique = Array.from(
      new Set<string>(properties.map((p) => normalizeAgriLocation(p.location)).filter(Boolean))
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
    activeTab !== 'all' ||
    Boolean(searchQuery.trim()) ||
    locationFilter !== 'all' ||
    budgetFilter !== 'all' ||
    areaFilter !== 'all' ||
    typeFilter !== 'all' ||
    sortBy !== 'featured';

  const handleResetFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setLocationFilter('all');
    setBudgetFilter('all');
    setAreaFilter('all');
    setTypeFilter('all');
    setSortBy('featured');
  };

  const filteredProperties = useMemo(() => {
    return properties.filter((prop) => {
      // Tab filter
      if (
        activeTab === 'highway' &&
        !prop.roadAccess?.toLowerCase().includes('highway') &&
        !prop.specialFeature?.toLowerCase().includes('highway')
      )
        return false;
      if (activeTab === 'water' && prop.waterSource !== 'Yes' && prop.waterSource !== 'Nearby')
        return false;
      if (
        activeTab === 'tar' &&
        !prop.roadAccess?.toLowerCase().includes('tar') &&
        !prop.roadAccess?.toLowerCase().includes('cement')
      )
        return false;
      if (activeTab === 'near' && (prop.distanceKm === undefined || prop.distanceKm > 40))
        return false;

      // Location filter
      if (locationFilter !== 'all') {
        const cleanLoc = normalizeAgriLocation(prop.location).toLowerCase();
        if (cleanLoc !== locationFilter.toLowerCase()) return false;
      }

      // Budget filter (Total Price in ₹)
      if (budgetFilter !== 'all') {
        const price = prop.price_value;
        if (budgetFilter === 'under-75l' && price >= 7500000) return false;
        if (budgetFilter === '75l-1.5cr' && (price < 7500000 || price > 15000000)) return false;
        if (budgetFilter === '1.5cr-3cr' && (price <= 15000000 || price > 30000000)) return false;
        if (budgetFilter === 'above-3cr' && price <= 30000000) return false;
      }

      // Area filter (Acres)
      if (areaFilter !== 'all') {
        const acres = prop.acresValue ?? 0;
        if (areaFilter === 'under-3' && acres >= 3) return false;
        if (areaFilter === '3-6' && (acres < 3 || acres > 6)) return false;
        if (areaFilter === '6-15' && (acres <= 6 || acres > 15)) return false;
        if (areaFilter === 'above-15' && acres <= 15) return false;
      }

      // Property Type filter
      if (typeFilter !== 'all') {
        const pType = (prop.propertyType || prop.type || '').toLowerCase();
        if (pType !== typeFilter.toLowerCase()) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = prop.name.toLowerCase().includes(q);
        const matchesNumber = prop.propertyNumber.toLowerCase().includes(q);
        const matchesLocation = prop.location.toLowerCase().includes(q);
        const matchesRoad = (prop.roadAccess || '').toLowerCase().includes(q);
        const matchesWater = (prop.waterSource || '').toLowerCase().includes(q);
        const matchesType = prop.type.toLowerCase().includes(q);
        const matchesFeature = (prop.specialFeature || '').toLowerCase().includes(q);
        const matchesPrice =
          prop.ratePerAcre.toLowerCase().includes(q) || prop.totalPrice.toLowerCase().includes(q);
        const matchesAcres = prop.totalLand.toLowerCase().includes(q);

        if (
          !matchesName &&
          !matchesNumber &&
          !matchesLocation &&
          !matchesRoad &&
          !matchesWater &&
          !matchesType &&
          !matchesFeature &&
          !matchesPrice &&
          !matchesAcres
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
  }, [properties, activeTab, searchQuery, locationFilter, budgetFilter, areaFilter, typeFilter, sortBy]);

  return (
    <section
      id="agricultural-land-section"
      className="pt-8 pb-16 sm:pt-10 sm:pb-20 scroll-mt-28 bg-[#F8F9FA] relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-8 h-[2px] bg-[#C5A059]" />
              <span className="text-xs uppercase tracking-widest text-[#0D3823] font-bold">
                Nagpur Acres • Verified Agricultural Land Holdings
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif-luxury font-bold text-[#0D3823] tracking-tight">
              Agricultural Land for Sale
            </h2>
            <p className="text-slate-600 text-sm mt-2 max-w-xl">
              Complete inventory of all {properties.length} verified agricultural land holdings,
              highway touch commercial &amp; farm parcels, tar road assets, and high-yield farmland
              near Nagpur.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-medium">
              Showing{' '}
              <strong className="text-[#0D3823] font-bold">{filteredProperties.length}</strong> of{' '}
              {properties.length} Properties (
              <strong className="text-emerald-700 font-bold">
                {properties.filter((p) => p.status !== 'Sold Out' && p.status !== 'Sold').length}{' '}
                Available
              </strong>
              )
            </span>
            {hasActiveFilters && (
              <button
                id="reset-properties-filter-btn"
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[#0D3823] text-xs font-semibold hover:border-[#C5A059] transition-colors shadow-xs cursor-pointer"
              >
                <RefreshCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar: Location, Budget, Area (Acres), Quick Tabs & Search */}
        <div className="p-4 sm:p-5 mb-8 rounded-2xl bg-white border border-slate-200 border-b-4 border-b-[#0D3823] shadow-lg space-y-4">
          {/* Row 1: Location, Budget, Area (Acres) & Search */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Location Filter */}
            <div>
              <label
                htmlFor="agri-location-filter"
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Location</span>
              </label>
              <select
                id="agri-location-filter"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F9FA] border border-slate-300 rounded-xl text-slate-800 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors cursor-pointer"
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
                htmlFor="agri-budget-filter"
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
              >
                <IndianRupee className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Budget</span>
              </label>
              <select
                id="agri-budget-filter"
                value={budgetFilter}
                onChange={(e) => setBudgetFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F9FA] border border-slate-300 rounded-xl text-slate-800 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors cursor-pointer"
              >
                <option value="all">All Budgets</option>
                <option value="under-75l">Under ₹75 Lakh</option>
                <option value="75l-1.5cr">₹75 Lakh – ₹1.50 Crore</option>
                <option value="1.5cr-3cr">₹1.50 Crore – ₹3 Crore</option>
                <option value="above-3cr">Above ₹3 Crore</option>
              </select>
            </div>

            {/* Area Filter (Acres) */}
            <div>
              <label
                htmlFor="agri-area-filter"
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
              >
                <Trees className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Area (Acres)</span>
              </label>
              <select
                id="agri-area-filter"
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F9FA] border border-slate-300 rounded-xl text-slate-800 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors cursor-pointer"
              >
                <option value="all">All Areas (Acres)</option>
                <option value="under-3">Under 3 Acres</option>
                <option value="3-6">3 – 6 Acres</option>
                <option value="6-15">6 – 15 Acres</option>
                <option value="above-15">Above 15 Acres</option>
              </select>
            </div>

            {/* Search Input */}
            <div>
              <label
                htmlFor="agri-search-input"
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D3823] mb-1.5"
              >
                <Search className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Keyword Search</span>
              </label>
              <div className="relative">
                <input
                  id="agri-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Kelzar, Highway, Parsodi..."
                  className="w-full pl-9 pr-8 py-2.5 bg-[#F8F9FA] border border-slate-300 rounded-xl text-slate-800 text-xs sm:text-sm focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Row 2: Quick Category Filter Chips */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-[#0D3823] text-[#E6C687] shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                All {properties.length} Properties
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('highway')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'highway'
                    ? 'bg-amber-700 text-white shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Route className="w-3.5 h-3.5" />
                <span>Highway Touch 🛣️</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('water')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'water'
                    ? 'bg-cyan-700 text-white shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Waves className="w-3.5 h-3.5" />
                <span>Water Available 💧</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tar')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'tar'
                    ? 'bg-slate-800 text-[#E6C687] shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Tar / Cement Road</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('near')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'near'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>≤ 40 km (Near Nagpur)</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {typeOptions.length > 1 && (
                <select
                  aria-label="Filter by property type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#F8F9FA] border border-slate-200 text-xs font-semibold text-[#0D3823] focus:outline-none focus:border-[#C5A059] cursor-pointer"
                >
                  <option value="all">All Types</option>
                  {typeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F8F9FA] border border-slate-200">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                <select
                  aria-label="Sort agricultural properties"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'featured' | 'newest' | 'price-asc' | 'price-desc')
                  }
                  className="bg-transparent text-xs font-semibold text-[#0D3823] focus:outline-none cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="newest">Sort: Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0D3823] text-xs font-bold transition-colors cursor-pointer"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Property Grid */}
        {filteredProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSavingImage={Boolean(savingPropertyIds?.[String(property.id)])}
                onBookNow={onBookNow}
                onViewDetails={onViewDetails}
                onUploadImage={onUploadImage}
                onRemoveImage={onRemoveImage}
                onDeletePostedProperty={onDeletePostedProperty}
              />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
            <SlidersHorizontal className="w-12 h-12 text-[#C5A059] mx-auto mb-4 opacity-70" />
            <h3 className="text-xl font-serif-luxury font-bold text-[#0D3823] mb-2">
              No matching agricultural land found
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              Try adjusting your location, budget, or acreage filters, or contact{' '}
              {COMPANY_DETAILS.name} directly on WhatsApp for custom requirements.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-6 py-2.5 rounded-xl bg-[#0D3823] text-[#E6C687] font-bold text-xs uppercase tracking-wider hover:bg-[#072618] transition-all cursor-pointer"
            >
              View All {properties.length} Properties
            </button>
          </div>
        )}

        {/* WhatsApp Advisory Banner */}
        <div className="mt-16 p-6 sm:p-8 rounded-2xl bg-[#0D3823] border border-[#C5A059]/40 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 text-white">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#C5A059]/20 text-[#E6C687] border border-[#C5A059]/30">
              <Sparkles className="w-3.5 h-3.5" />
              Direct Nagpur Acres WhatsApp Channel
            </div>
            <h3 className="text-2xl sm:text-3xl font-serif-luxury font-bold text-white">
              Interested in a private site walkthrough for any of these parcels?
            </h3>
            <p className="text-sm text-slate-200 max-w-xl">
              Connect directly with {COMPANY_DETAILS.name} at {COMPANY_DETAILS.phoneDisplay} to
              schedule on-ground inspections, inspect revenue 7/12 land records, and discuss price
              negotiations.
            </p>
          </div>

          <a
            href={`https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent(
              'Hello Nagpur Acres, I would like to schedule a site visit to inspect land properties near Nagpur.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider shrink-0 shadow-lg shadow-emerald-950/30 transition-all cursor-pointer"
          >
            Direct WhatsApp (+91 87677 82263)
          </a>
        </div>
      </div>
    </section>
  );
};
