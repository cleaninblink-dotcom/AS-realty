import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Trees, Home } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PropertyPhotoUploadSection } from './components/PropertyPhotoUploadSection';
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
import { PROPERTIES } from './data/properties';
import { Property } from './types';
import {
  loadCachedPropertyImages,
  saveCachedPropertyImage,
  removeCachedPropertyImage,
} from './lib/image-storage';
import {
  subscribePropertyImages,
  saveFirestorePropertyImage,
  deleteFirestorePropertyImage,
} from './lib/firestore-service';

export default function App() {
  // Uploaded property images synced live via Firestore + cached in IndexedDB
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [savingPropertyIds, setSavingPropertyIds] = useState<Record<string, boolean>>({});
  const inFlightUploadsRef = useRef<Set<string>>(new Set());

  // Dynamic theme based on active property section ('agricultural' = Forest Green, 'residential' = Professional Blue)
  const [activeTheme, setActiveTheme] = useState<'agricultural' | 'residential'>('agricultural');

  // Modal states
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedPropertyForBooking, setSelectedPropertyForBooking] = useState<Property | null>(null);
  const [selectedPropertyIdForDetail, setSelectedPropertyIdForDetail] = useState<string | number | null>(null);

  // Hydrate cached images from IndexedDB immediately, then sync live from Firestore
  useEffect(() => {
    let isMounted = true;
    let firestoreHydrated = false;

    loadCachedPropertyImages().then((cached) => {
      if (isMounted && !firestoreHydrated && Object.keys(cached).length > 0) {
        setCustomImages((prev) => ({ ...cached, ...prev }));
      }
    });

    const unsubscribe = subscribePropertyImages(
      (remoteImages) => {
        if (!isMounted) return;
        firestoreHydrated = true;
        setCustomImages((prev) => {
          // Preserve any image currently mid-upload while adopting authoritative Firestore images
          const next: Record<string, string> = { ...remoteImages };
          Object.keys(prev).forEach((key) => {
            if (!(key in next) && inFlightUploadsRef.current.has(key)) {
              next[key] = prev[key];
            }
          });
          return next;
        });
        // Keep IndexedDB cache fresh in the background
        Object.entries(remoteImages).forEach(([id, dataUrl]) => {
          saveCachedPropertyImage(id, dataUrl).catch(() => {});
        });
      },
      () => {
        // Offline or permission fallback keeps IndexedDB/in-memory images usable
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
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

  const handleUploadPropertyImage = useCallback(
    async (propertyId: string | number, dataUrl: string, fileName?: string) => {
      const key = String(propertyId);
      inFlightUploadsRef.current.add(key);
      // Optimistically render immediately so the uploaded image appears right away
      setCustomImages((prev) => ({ ...prev, [key]: dataUrl }));
      setSavingPropertyIds((prev) => ({ ...prev, [key]: true }));

      try {
        await saveCachedPropertyImage(key, dataUrl);
        await saveFirestorePropertyImage(key, dataUrl, fileName);
      } catch (err) {
        // Local IndexedDB cache and UI state still preserve the uploaded image even if offline
        console.error('Failed to sync property image to Firestore:', err);
      } finally {
        inFlightUploadsRef.current.delete(key);
        setSavingPropertyIds((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    []
  );

  const handleRemovePropertyImage = useCallback(async (propertyId: string | number) => {
    const key = String(propertyId);
    inFlightUploadsRef.current.delete(key);
    setCustomImages((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSavingPropertyIds((prev) => ({ ...prev, [key]: true }));

    try {
      await removeCachedPropertyImage(key);
      await deleteFirestorePropertyImage(key);
    } catch (err) {
      console.error('Failed to delete property image from Firestore:', err);
    } finally {
      setSavingPropertyIds((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }, []);

  const hydratedProperties = useMemo<Property[]>(() => {
    const getSortPriority = (prop: Property): number => {
      if (prop.status === 'Sold Out' || prop.status === 'Sold') return 3;
      if (prop.status === 'Urgent Sale') return 0;
      if (prop.isFeatured) return 1;
      return 2;
    };

    return PROPERTIES.map((prop) => {
      const uploaded = customImages[String(prop.id)];
      if (!uploaded) return prop;
      return {
        ...prop,
        imageUrl: uploaded,
        heroImage: uploaded,
        gallery: [uploaded],
      };
    }).sort((a, b) => getSortPriority(a) - getSortPriority(b));
  }, [customImages]);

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

  const handleScrollToSection = (sectionId: string) => {
    if (sectionId === 'residential-plots-section') {
      setActiveTheme('residential');
    } else if (sectionId === 'agricultural-land-section' || sectionId === 'upload-photos-section') {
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
        {/* Dedicated Property Image Upload Section */}
        <PropertyPhotoUploadSection
          agriculturalProperties={agriculturalProperties}
          residentialProperties={residentialProperties}
          uploadedImages={customImages}
          savingPropertyIds={savingPropertyIds}
          activeTheme={activeTheme}
          onUploadImage={handleUploadPropertyImage}
          onRemoveImage={handleRemovePropertyImage}
        />

        {/* Section 1 (FIRST): Agricultural Land for Sale — Original Forest Green Theme Unchanged */}
        <PropertyGrid
          properties={agriculturalProperties}
          savingPropertyIds={savingPropertyIds}
          onBookNow={handleBookFromCard}
          onViewDetails={handleViewDetails}
          onUploadImage={handleUploadPropertyImage}
          onRemoveImage={handleRemovePropertyImage}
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
          savingPropertyIds={savingPropertyIds}
          isActiveTheme={activeTheme === 'residential'}
          onBookNow={handleOpenBooking}
          onViewDetails={handleViewDetails}
          onUploadImage={handleUploadPropertyImage}
          onRemoveImage={handleRemovePropertyImage}
          onScrollToAgricultural={() => handleScrollToSection('agricultural-land-section')}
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
      />

      {/* Detailed Property Specifications Modal */}
      <PropertyDetailModal
        property={selectedPropertyForDetail}
        isSavingImage={
          selectedPropertyForDetail
            ? Boolean(savingPropertyIds[String(selectedPropertyForDetail.id)])
            : false
        }
        onClose={handleCloseDetailModal}
        onBookNow={handleBookFromCard}
        onUploadImage={handleUploadPropertyImage}
        onRemoveImage={handleRemovePropertyImage}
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
