import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Trees, Home } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ResidentialPlotsSection } from './components/ResidentialPlotsSection';
import { PropertyGrid } from './components/PropertyGrid';
import { PropertyComparisonTable } from './components/PropertyComparisonTable';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { TestimonialSlider } from './components/TestimonialSlider';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { BookVisitModal } from './components/BookVisitModal';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { PostPropertySection } from './components/PostPropertySection';
import { PROPERTIES } from './data/properties';
import { Property } from './types';
import {
  subscribePostedProperties,
  mapPostedPropertyToProperty,
  deletePostedProperty,
  REMOVED_POSTED_PROPERTY_IDS,
  FirestorePostedProperty,
} from './lib/firestore-service';
import { useAuth } from './context/AuthContext';

const CUSTOM_IMAGES_STORAGE_KEY = 'nagpur_acres_custom_property_images_v1';

function loadStoredCustomImages(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(CUSTOM_IMAGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function App() {
  // Custom uploaded images for missing or failed property image URLs
  const [customImages, setCustomImages] = useState<Record<string, string>>(() =>
    loadStoredCustomImages()
  );

  // Dynamic theme based on active property section ('agricultural' = Forest Green, 'residential' = Professional Blue)
  const [activeTheme, setActiveTheme] = useState<'agricultural' | 'residential'>('agricultural');

  const { isAdmin, signInWithGoogle, signOut } = useAuth();

  // Visitor-posted properties loaded live from Firestore (without seller contact numbers)
  const [postedProperties, setPostedProperties] = useState<FirestorePostedProperty[]>([]);

  // Modal states
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedPropertyForBooking, setSelectedPropertyForBooking] = useState<Property | null>(null);
  const [selectedPropertyIdForDetail, setSelectedPropertyIdForDetail] = useState<string | number | null>(null);

  useEffect(() => {
    const unsubscribe = subscribePostedProperties((items) => {
      setPostedProperties(items);
    });
    return () => unsubscribe();
  }, []);

  // Permanently purge removed listing IDs from Firestore once the owner signs in
  useEffect(() => {
    if (!isAdmin) return;
    REMOVED_POSTED_PROPERTY_IDS.forEach((id) => {
      deletePostedProperty(id).catch(() => {
        // Ignore if already deleted
      });
    });
  }, [isAdmin]);

  const handlePropertyPosted = useCallback((posted: FirestorePostedProperty) => {
    setPostedProperties((prev) => [posted, ...prev.filter((item) => item.id !== posted.id)]);
  }, []);

  const handleDeletePostedProperty = useCallback(async (propertyId: string) => {
    await deletePostedProperty(propertyId);
    setPostedProperties((prev) => prev.filter((item) => item.id !== propertyId));
  }, []);

  // Automatically switch theme smoothly to blue when entering Residential Plots, and back to Forest Green when returning to Agricultural Land
  useEffect(() => {
    let rafId = 0;

    const syncThemeWithScroll = () => {
      const residentialEl = document.getElementById('residential-plots-section');
      if (!residentialEl) return;

      const rect = residentialEl.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.42;
      const isInResidential = rect.top <= triggerY && rect.bottom >= 96;

      setActiveTheme((prev) => {
        const next = isInResidential ? 'residential' : 'agricultural';
        return prev === next ? prev : next;
      });
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncThemeWithScroll();
      });
    };

    syncThemeWithScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const handleUploadPropertyImage = useCallback((propertyId: string | number, dataUrl: string) => {
    const key = String(propertyId);
    setCustomImages((prev) => {
      const next = { ...prev, [key]: dataUrl };
      try {
        window.localStorage.setItem(CUSTOM_IMAGES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors while preserving in-memory uploaded image
      }
      return next;
    });
  }, []);

  const hydratedProperties = useMemo<Property[]>(() => {
    const getSortPriority = (prop: Property): number => {
      if (String(prop.id).startsWith('post_')) return -1;
      if (prop.status === 'Sold Out' || prop.status === 'Sold') return 3;
      if (prop.status === 'Urgent Sale') return 0;
      if (prop.isFeatured) return 1;
      return 2;
    };

    const mappedPosted = postedProperties.map((docData, idx) =>
      mapPostedPropertyToProperty(docData, idx)
    );

    const staticWithCustomImages = PROPERTIES.map((prop) => {
      const uploaded = customImages[String(prop.id)];
      if (!uploaded) return prop;
      return {
        ...prop,
        imageUrl: uploaded,
        heroImage: uploaded,
        gallery: [uploaded],
      };
    });

    return [...mappedPosted, ...staticWithCustomImages].sort(
      (a, b) => getSortPriority(a) - getSortPriority(b)
    );
  }, [customImages, postedProperties]);

  const residentialProperties = useMemo(
    () => hydratedProperties.filter((p) => p.category === 'residential'),
    [hydratedProperties]
  );

  const agriculturalProperties = useMemo(
    () => hydratedProperties.filter((p) => p.category !== 'residential'),
    [hydratedProperties]
  );

  const selectedPropertyForDetail = useMemo(() => {
    if (selectedPropertyIdForDetail === null) return null;
    return (
      hydratedProperties.find((p) => String(p.id) === String(selectedPropertyIdForDetail)) || null
    );
  }, [hydratedProperties, selectedPropertyIdForDetail]);

  // Support direct property links shared via WhatsApp (e.g., /?property=post_...)
  const handledDeepLinkRef = useRef<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedId = params.get('property');
    if (!linkedId || handledDeepLinkRef.current === linkedId) return;

    const match = hydratedProperties.find((p) => String(p.id) === linkedId);
    if (match) {
      handledDeepLinkRef.current = linkedId;
      setSelectedPropertyIdForDetail(match.id);
      const sectionId =
        match.category === 'residential'
          ? 'residential-plots-section'
          : 'agricultural-land-section';
      setActiveTheme(match.category === 'residential' ? 'residential' : 'agricultural');
      const sectionEl = document.getElementById(sectionId);
      if (sectionEl) {
        sectionEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [hydratedProperties]);

  const handleScrollToSection = (sectionId: string) => {
    if (sectionId === 'residential-plots-section') {
      setActiveTheme('residential');
    } else if (sectionId === 'agricultural-land-section') {
      setActiveTheme('agricultural');
    }

    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenBooking = (property?: Property | null) => {
    setSelectedPropertyForBooking(property || null);
    setIsBookingOpen(true);
  };

  const handleCloseBooking = () => {
    setIsBookingOpen(false);
    setSelectedPropertyForBooking(null);
  };

  const handleViewDetails = (property: Property) => {
    setSelectedPropertyIdForDetail(property.id);
  };

  const handleCloseDetailModal = () => {
    setSelectedPropertyIdForDetail(null);
    const params = new URLSearchParams(window.location.search);
    if (params.has('property')) {
      params.delete('property');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const handleBookFromCard = (property: Property) => {
    setSelectedPropertyForBooking(property);
    setIsBookingOpen(true);
  };

  return (
    <div
      className={`min-h-screen text-[#0F172A] transition-colors duration-700 ease-in-out ${
        activeTheme === 'residential'
          ? 'bg-[#EFF6FF] selection:bg-[#2563EB] selection:text-white'
          : 'bg-[#F8F9FA] selection:bg-[#C5A059] selection:text-white'
      }`}
    >
      {/* Navigation Bar (smoothly adapts between Forest Green and Blue) */}
      <Navbar
        activeTheme={activeTheme}
        onOpenBooking={() => handleOpenBooking(null)}
        onScrollToSection={handleScrollToSection}
      />

      {/* Main Content Area */}
      <main>
        {/* Section 1 (FIRST): Agricultural Land for Sale — Original Forest Green Theme Unchanged */}
        <PropertyGrid
          properties={agriculturalProperties}
          onBookNow={handleBookFromCard}
          onViewDetails={handleViewDetails}
          onUploadImage={handleUploadPropertyImage}
          onDeletePostedProperty={isAdmin ? handleDeletePostedProperty : undefined}
        />

        {/* Smooth Visual Theme Transition Bridge (Forest Green -> Professional Blue) */}
        <div
          aria-label="Switch between Agricultural Land and Residential Plots"
          className="relative py-8 sm:py-10 bg-gradient-to-b from-[#F8F9FA] via-[#E9F2FB] to-[#EFF6FF] transition-colors duration-700"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
            <div className="w-full h-[2px] bg-gradient-to-r from-[#0D3823]/40 via-[#2563EB]/60 to-[#0B2545]/40 rounded-full mb-5" />
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-white/95 border border-slate-200/90 shadow-md backdrop-blur-sm gap-1.5">
              <button
                type="button"
                onClick={() => handleScrollToSection('agricultural-land-section')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-500 cursor-pointer ${
                  activeTheme === 'agricultural'
                    ? 'bg-[#0D3823] text-[#E6C687] shadow-sm'
                    : 'text-[#0D3823] hover:bg-emerald-50'
                }`}
              >
                <Trees className="w-3.5 h-3.5" />
                <span>Agricultural Land</span>
              </button>
              <button
                type="button"
                onClick={() => handleScrollToSection('residential-plots-section')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-500 cursor-pointer ${
                  activeTheme === 'residential'
                    ? 'bg-gradient-to-r from-[#0B2545] to-[#1D4ED8] text-white shadow-sm'
                    : 'text-[#1E3A8A] hover:bg-blue-50'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Residential Plots</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 2 (SECOND): Residential Plots for Sale — Professional Blue Theme */}
        <ResidentialPlotsSection
          properties={residentialProperties}
          isActiveTheme={activeTheme === 'residential'}
          onBookNow={handleOpenBooking}
          onViewDetails={handleViewDetails}
          onUploadImage={handleUploadPropertyImage}
          onDeletePostedProperty={isAdmin ? handleDeletePostedProperty : undefined}
          onScrollToAgricultural={() => handleScrollToSection('agricultural-land-section')}
        />

        {/* Post Your Property Section (Image, Type, Location, Price uploaded to website; Contact sent only to Owner WhatsApp) */}
        <PostPropertySection
          onPropertyPosted={handlePropertyPosted}
          onViewSection={handleScrollToSection}
        />

        {/* Dedicated Property Comparison Matrix Table */}
        <PropertyComparisonTable
          properties={agriculturalProperties}
          onSelectProperty={handleViewDetails}
          onBookVisit={handleBookFromCard}
        />

        {/* Architectural Advisory Hero Section */}
        <Hero onOpenBooking={() => handleOpenBooking(null)} />

        {/* About Nagpur Acres & Due Diligence */}
        <AboutSection onOpenBooking={() => handleOpenBooking(null)} />

        {/* Bespoke Client Services & VIP Privileges */}
        <ServicesSection onOpenBooking={() => handleOpenBooking(null)} />

        {/* Client Reviews & Verified Testimonial Slider */}
        <TestimonialSlider />

        {/* Contact Us & Direct Inquiry Section */}
        <ContactSection onOpenBooking={() => handleOpenBooking(null)} />
      </main>

      {/* Site Footer */}
      <Footer
        onScrollToSection={handleScrollToSection}
        onOpenBooking={() => handleOpenBooking(null)}
        isAdmin={isAdmin}
        onAdminSignIn={() => {
          void signInWithGoogle();
        }}
        onAdminSignOut={() => {
          void signOut();
        }}
      />

      {/* Detailed Property Specifications Modal */}
      <PropertyDetailModal
        property={selectedPropertyForDetail}
        onClose={handleCloseDetailModal}
        onBookNow={handleBookFromCard}
        onUploadImage={handleUploadPropertyImage}
      />

      {/* Direct WhatsApp Consultation Booking Modal */}
      <BookVisitModal
        isOpen={isBookingOpen}
        onClose={handleCloseBooking}
        selectedProperty={selectedPropertyForBooking}
      />
    </div>
  );
}
