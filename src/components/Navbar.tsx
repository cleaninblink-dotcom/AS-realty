import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  Building,
  ChevronRight,
  Instagram,
  MessageSquare,
  Home,
  Trees,
  ArrowDown,
  ArrowUp,
  PlusCircle,
} from 'lucide-react';
import { COMPANY_DETAILS } from '../data/properties';

interface NavbarProps {
  activeTheme: 'agricultural' | 'residential';
  onOpenBooking: () => void;
  onOpenPostProperty: () => void;
  onScrollToSection: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTheme,
  onOpenBooking,
  onOpenPostProperty,
  onScrollToSection,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const isBlueTheme = activeTheme === 'residential';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Agricultural Land for Sale', id: 'agricultural-land-section' },
    { name: 'Residential Plots for Sale', id: 'residential-plots-section' },
    { name: 'Property Comparison', id: 'comparison-section' },
    { name: 'About Nagpur Acres', id: 'about-us-section' },
    { name: 'Private Services', id: 'services-section' },
    { name: 'Client Reviews', id: 'testimonials-section' },
    { name: 'Contact & Offices', id: 'contact-section' },
  ];

  const handleNavClick = (id: string) => {
    setMobileMenuOpen(false);
    onScrollToSection(id);
  };

  return (
    <header
      id="main-navigation-header"
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-700 ease-in-out ${
        isBlueTheme
          ? isScrolled
            ? 'bg-[#0B2545]/95 backdrop-blur-md border-b border-[#60A5FA]/35 py-2.5 sm:py-3 shadow-lg shadow-[#0B2545]/30'
            : 'bg-[#0B2545] py-3.5 sm:py-4 border-b border-[#071A33]'
          : isScrolled
            ? 'bg-[#0D3823]/95 backdrop-blur-md border-b border-[#C5A059]/30 py-2.5 sm:py-3 shadow-lg shadow-[#0D3823]/30'
            : 'bg-[#0D3823] py-3.5 sm:py-4 border-b border-[#072618]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <div
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 sm:gap-3 cursor-pointer group select-none min-w-0"
        >
          {/* Custom Logo Image with Accent Frame & Monogram Fallback */}
          <div
            className={`w-9 h-9 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-lg bg-black border overflow-hidden flex items-center justify-center shadow-md transition-all duration-700 shrink-0 ${
              isBlueTheme
                ? 'border-[#60A5FA]/80 group-hover:border-[#93C5FD]'
                : 'border-[#C5A059]/80 group-hover:border-[#E6C687]'
            }`}
          >
            {!logoError && COMPANY_DETAILS.logoUrl ? (
              <img
                src={COMPANY_DETAILS.logoUrl}
                alt="Nagpur Acres Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={() => setLogoError(true)}
              />
            ) : (
              <span
                className={`font-cinzel text-base sm:text-xl font-bold tracking-tighter transition-colors duration-700 ${
                  isBlueTheme ? 'text-[#93C5FD]' : 'text-[#E6C687]'
                }`}
              >
                NA
              </span>
            )}
          </div>

          <div className="min-w-0">
            <span className="font-cinzel text-base sm:text-xl xl:text-2xl font-bold tracking-wider sm:tracking-widest text-white flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">
              NAGPUR{' '}
              <span
                className={`transition-colors duration-700 ${
                  isBlueTheme ? 'text-[#60A5FA]' : 'text-[#C5A059]'
                }`}
              >
                ACRES
              </span>
            </span>
          </div>
        </div>

        {/* Desktop Section Links */}
        <nav aria-label="Property sections" className="hidden lg:flex items-center gap-1 xl:gap-2">
          <button
            type="button"
            onClick={() => handleNavClick('agricultural-land-section')}
            className={`px-2.5 xl:px-3.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold uppercase tracking-wider transition-all duration-500 cursor-pointer whitespace-nowrap ${
              !isBlueTheme
                ? 'bg-[#072618] text-[#E6C687] border border-[#C5A059]/40'
                : 'text-slate-200 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
          >
            Agricultural Land
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('residential-plots-section')}
            className={`px-2.5 xl:px-3.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold uppercase tracking-wider transition-all duration-500 cursor-pointer whitespace-nowrap ${
              isBlueTheme
                ? 'bg-[#1D4ED8] text-white border border-[#93C5FD]/50 shadow-sm shadow-blue-950/30'
                : 'text-slate-200 hover:text-[#E6C687] hover:bg-white/10 border border-transparent'
            }`}
          >
            Residential Plots
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('comparison-section')}
            className={`px-2.5 xl:px-3.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold uppercase tracking-wider transition-colors duration-500 cursor-pointer whitespace-nowrap ${
              isBlueTheme
                ? 'text-slate-200 hover:text-[#93C5FD]'
                : 'text-slate-200 hover:text-[#E6C687]'
            }`}
          >
            Comparison
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('contact-section')}
            className={`px-2.5 xl:px-3.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold uppercase tracking-wider transition-colors duration-500 cursor-pointer whitespace-nowrap ${
              isBlueTheme
                ? 'text-slate-200 hover:text-[#93C5FD]'
                : 'text-slate-200 hover:text-[#E6C687]'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Action Group: Consultations, Instagram, Post Property (lg+) & Mobile/Tablet Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Instagram Link (sm+) */}
          <a
            id="nav-instagram-button"
            href={COMPANY_DETAILS.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`hidden sm:flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-lg border text-xs font-semibold text-slate-200 transition-all duration-700 group ${
              isBlueTheme
                ? 'bg-[#071A33] border-[#60A5FA]/40 hover:border-[#93C5FD] hover:text-[#93C5FD]'
                : 'bg-[#072618] border-[#C5A059]/40 hover:border-[#E6C687] hover:text-[#E6C687]'
            }`}
            title={`Follow us on Instagram ${COMPANY_DETAILS.instagramHandle}`}
          >
            <Instagram
              className={`w-3.5 h-3.5 group-hover:scale-110 transition-all duration-700 ${
                isBlueTheme ? 'text-[#93C5FD]' : 'text-[#E6C687]'
              }`}
            />
            <span className="hidden xl:inline text-[11px]">Follow</span>
          </a>

          {/* Post Your Property CTA (Desktop lg+; on mobile/tablet it sits in the bar left of Residential Plots) */}
          <button
            id="nav-post-property-button"
            type="button"
            onClick={() => onOpenPostProperty()}
            className={`hidden lg:flex items-center gap-1.5 px-3 xl:px-3.5 py-2 rounded-lg font-bold text-[11px] xl:text-xs uppercase tracking-wider border shadow-sm transition-all duration-500 active:scale-95 cursor-pointer whitespace-nowrap ${
              isBlueTheme
                ? 'bg-[#071A33] border-[#60A5FA]/70 text-[#93C5FD] hover:bg-[#1D4ED8] hover:text-white'
                : 'bg-[#072618] border-[#C5A059]/80 text-[#E6C687] hover:bg-[#C5A059] hover:text-[#0D3823]'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Post Your Property</span>
          </button>

          {/* Schedule Consultation CTA (sm+) */}
          <button
            id="nav-contact-us-button"
            onClick={() => onOpenBooking()}
            className={`hidden sm:flex items-center gap-2 px-3 xl:px-4 py-2 rounded-lg font-bold text-[11px] xl:text-xs uppercase tracking-wider shadow-md transition-all duration-700 transform active:scale-95 cursor-pointer whitespace-nowrap ${
              isBlueTheme
                ? 'bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#0284C7] hover:from-[#1D4ED8] hover:to-[#0369A1] text-white shadow-blue-950/30'
                : 'bg-gradient-to-r from-[#C5A059] via-[#D4AF37] to-[#E6C687] hover:from-[#B8924B] hover:to-[#D9B97A] text-[#0D3823] shadow-[#C5A059]/20'
            }`}
          >
            <Building
              className={`w-3.5 h-3.5 transition-colors duration-700 ${
                isBlueTheme ? 'text-white' : 'text-[#0D3823]'
              }`}
            />
            <span>Schedule Meeting</span>
          </button>

          {/* Menu Button (always clearly visible on mobile & tablet < lg) */}
          <button
            id="mobile-menu-toggle-btn"
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:p-2 rounded-lg border border-white/25 text-slate-100 hover:text-white focus:outline-none transition-colors duration-700 cursor-pointer shrink-0 ${
              isBlueTheme ? 'bg-[#071A33]' : 'bg-[#072618]'
            }`}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
            <span className="text-[11px] font-bold uppercase tracking-wider sm:hidden">Menu</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Bar: Post Your Property (Left) + Residential Plots / Agricultural Land Switcher (Right) */}
      <div
        className={`lg:hidden mt-2.5 pt-2 border-t transition-colors duration-700 ${
          isBlueTheme ? 'border-[#60A5FA]/20' : 'border-[#C5A059]/20'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <button
            id="mobile-nav-post-property-button"
            type="button"
            onClick={() => onOpenPostProperty()}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg font-bold text-[10.5px] sm:text-xs uppercase tracking-wider border shadow-sm transition-all active:scale-95 cursor-pointer shrink-0 ${
              isBlueTheme
                ? 'bg-[#071A33] border-[#60A5FA]/70 text-[#93C5FD] hover:bg-[#1D4ED8] hover:text-white'
                : 'bg-[#072618] border-[#C5A059]/80 text-[#E6C687] hover:bg-[#C5A059] hover:text-[#0D3823]'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Post <span className="hidden min-[380px]:inline">Your </span>Property
            </span>
          </button>

          {!isBlueTheme ? (
            <button
              id="mobile-switch-to-residential-btn"
              type="button"
              onClick={() => handleNavClick('residential-plots-section')}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:from-[#1E40AF] hover:to-[#1D4ED8] text-white border border-blue-300/40 font-bold text-[10.5px] sm:text-xs uppercase tracking-wider shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <Home className="w-3.5 h-3.5 text-sky-200 shrink-0" />
              <span>Residential Plots</span>
              <ArrowDown className="w-3 h-3 text-sky-200 shrink-0" />
            </button>
          ) : (
            <button
              id="mobile-switch-to-agricultural-btn"
              type="button"
              onClick={() => handleNavClick('agricultural-land-section')}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0D3823] hover:bg-[#072618] text-[#E6C687] border border-[#C5A059]/60 font-bold text-[10.5px] sm:text-xs uppercase tracking-wider shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <Trees className="w-3.5 h-3.5 text-[#E6C687] shrink-0" />
              <span>Agricultural Land</span>
              <ArrowUp className="w-3 h-3 text-[#E6C687] shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className={`lg:hidden border-b px-6 py-6 space-y-4 backdrop-blur-xl animate-fadeIn transition-colors duration-700 ${
            isBlueTheme
              ? 'bg-[#0B2545] border-[#60A5FA]/30'
              : 'bg-[#0D3823] border-[#C5A059]/30'
          }`}
        >
          <div className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`flex items-center justify-between text-left py-2.5 text-xs uppercase tracking-wider text-slate-200 border-b border-white/10 transition-colors ${
                  isBlueTheme ? 'hover:text-[#93C5FD]' : 'hover:text-[#E6C687]'
                }`}
              >
                <span>{link.name}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenPostProperty();
              }}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-xs uppercase tracking-wider border shadow-sm cursor-pointer transition-all ${
                isBlueTheme
                  ? 'bg-[#071A33] border-[#60A5FA]/70 text-[#93C5FD]'
                  : 'bg-[#072618] border-[#C5A059] text-[#E6C687]'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post Your Property</span>
            </button>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenBooking();
              }}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer transition-all duration-700 ${
                isBlueTheme
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#0284C7] text-white'
                  : 'bg-gradient-to-r from-[#C5A059] to-[#E6C687] text-[#0D3823]'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Schedule Consultation</span>
            </button>

            <a
              href={`https://wa.me/${COMPANY_DETAILS.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-white font-medium text-xs transition-colors duration-700 ${
                isBlueTheme
                  ? 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Direct WhatsApp: {COMPANY_DETAILS.phoneDisplay}</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
