import React from 'react';
import { Shield, Building, ArrowUpRight, Lock, Sparkles } from 'lucide-react';
import { COMPANY_DETAILS } from '../data/properties';

interface AboutSectionProps {
  onOpenBooking: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ onOpenBooking }) => {
  const pillars = [
    {
      icon: Shield,
      title: 'Uncompromised Due Diligence',
      description:
        'Every parcel under our representation undergoes thorough legal scrutiny, 7/12 & title chain verification, and compliance checks prior to presentation.',
    },
    {
      icon: Lock,
      title: 'Absolute Discretion & Privacy',
      description:
        'Serving families, investors, and corporate buyers with transparent documentation, private site visits, and confidential negotiations.',
    },
    {
      icon: Building,
      title: 'Direct Owner & Layout Access',
      description:
        'Direct coordination with verified landowners and sanctioned residential layouts across Nagpur for clear, fair valuations.',
    },
    {
      icon: Sparkles,
      title: 'End-to-End Advisory',
      description:
        'Complete guidance spanning site inspection, boundary verification, legal paperwork review, and seamless freehold registration.',
    },
  ];

  return (
    <section
      id="about-us-section"
      className="py-20 sm:py-24 bg-white relative overflow-hidden border-t border-b border-slate-200"
    >
      {/* Subtle geometric grid background */}
      <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#0D3823_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0D3823] border border-[#C5A059]/40 text-xs text-[#E6C687] uppercase tracking-widest font-semibold mb-3">
            Heritage &amp; Distinction
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif-luxury font-bold text-[#0D3823] tracking-tight">
            About <span className="text-[#C5A059]">{COMPANY_DETAILS.name}</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 font-light leading-relaxed">
            {COMPANY_DETAILS.name} is built on the cornerstone principles of trust, transparent
            valuation, and verified clear-title agricultural land and residential plots across
            Nagpur.
          </p>

          {/* Credential Metrics */}
          <div className="grid grid-cols-3 gap-3 max-w-2xl mx-auto mt-8">
            <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-slate-200">
              <span className="text-xl sm:text-2xl font-serif-luxury font-bold text-[#0D3823] block">
                15+
              </span>
              <span className="text-xs text-slate-600">Years Market Standing</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-slate-200">
              <span className="text-xl sm:text-2xl font-serif-luxury font-bold text-[#0D3823] block">
                100%
              </span>
              <span className="text-xs text-slate-600">Clear Title Verified</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-slate-200">
              <span className="text-xl sm:text-2xl font-serif-luxury font-bold text-[#0D3823] block">
                ₹250+ Cr
              </span>
              <span className="text-xs text-slate-600">Nagpur Portfolio Value</span>
            </div>
          </div>
        </div>

        {/* 4 Pillars of Trust Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-[#F8F9FA] border border-slate-200 border-b-4 border-b-[#0D3823] hover:border-b-[#C5A059] transition-all group shadow-sm hover:shadow-md"
              >
                <div className="w-12 h-12 rounded-xl bg-[#0D3823] text-[#E6C687] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
                  <Icon className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-serif-luxury font-bold text-[#0D3823] mb-2 group-hover:text-[#C5A059] transition-colors">
                  {pillar.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">{pillar.description}</p>
              </div>
            );
          })}
        </div>

        {/* Consultation CTA */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={onOpenBooking}
            className="flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#E6C687] hover:from-[#B8924B] hover:to-[#D9B97A] text-[#0D3823] font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#C5A059]/20 transition-all cursor-pointer"
          >
            <span>Schedule Consultation with {COMPANY_DETAILS.name}</span>
            <ArrowUpRight className="w-4 h-4 text-[#0D3823]" />
          </button>
        </div>
      </div>
    </section>
  );
};
