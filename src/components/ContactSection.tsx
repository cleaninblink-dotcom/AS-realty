import React, { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Instagram,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { COMPANY_DETAILS } from '../data/properties';
import { submitCustomerLead } from '../lib/firestore-service';

interface ContactSectionProps {
  onOpenBooking: () => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ onOpenBooking }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [interest, setInterest] = useState('Agricultural Farmland, Fields & Country Estates (Pench, Katol, Umred)');
  const [message, setMessage] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedWhatsappUrl, setSubmittedWhatsappUrl] = useState<string | null>(null);

  const handleDirectEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await submitCustomerLead({
        customerName: name,
        mobileNumber: phone,
        email,
        propertyName: interest,
        message: message.trim() || 'Requested a callback via Contact Form.',
        source: 'Contact Form',
        honeypot: websiteTrap,
      });

      const formattedMessage = `Hello Nagpur Acres,\nI would like to inquire regarding real estate advisory with ${COMPANY_DETAILS.name}.\n👤 Name: ${name.trim()}\n📱 Phone: ${phone.trim()}\n🏢 Interest: ${interest}\n💬 Message: ${message.trim() || 'Please arrange a call back.'}`;
      const url = `https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent(formattedMessage)}`;
      setSubmittedWhatsappUrl(url);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit enquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact-section" className="py-20 bg-white relative border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Contact Details & Leadership Column */}
          <div className="lg:col-span-6 space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0D3823] border border-[#C5A059]/40 text-xs text-[#E6C687] uppercase tracking-widest font-semibold mb-3">
                Private Advisory
              </div>
              <h2 className="text-3xl sm:text-4xl font-serif-luxury font-bold text-[#0D3823] tracking-tight">
                Connect with Nagpur Acres
              </h2>
              <p className="text-slate-600 text-sm mt-2 leading-relaxed max-w-lg">
                Whether you are exploring verified agricultural land, sanctioned residential plots, or arranging a confidential meeting with <strong className="text-[#0D3823] font-semibold">{COMPANY_DETAILS.name}</strong>, our executive desk is at your service.
              </p>
            </div>

            {/* Direct Channel Cards */}
            <div className="space-y-4">
              {/* WhatsApp Direct */}
              <a
                href={`https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent('Hello Nagpur Acres, I would like to schedule a private advisory meeting.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-5 rounded-2xl bg-[#F8F9FA] border border-slate-200 border-b-4 border-b-emerald-600 hover:border-b-emerald-500 transition-all flex items-start gap-4 group block shadow-sm hover:shadow-md"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-emerald-600 font-bold">
                      Instant WhatsApp Concierge
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">Average Reply &lt; 15 mins</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0D3823] mt-0.5 group-hover:text-emerald-700 transition-colors">
                    {COMPANY_DETAILS.phoneDisplay}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Direct line for site visits, portfolio dossiers, and meeting coordination.
                  </p>
                </div>
              </a>

              {/* Direct Email */}
              <div className="p-5 rounded-2xl bg-[#F8F9FA] border border-slate-200 border-b-4 border-b-[#0D3823] flex items-start gap-4 shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-[#0D3823] text-[#E6C687] border border-[#C5A059]/40 flex items-center justify-center shrink-0 shadow-sm">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold block">
                    Confidential Dossier Inquiries
                  </span>
                  <a
                    href={`mailto:${COMPANY_DETAILS.email}`}
                    className="text-base font-bold text-[#0D3823] hover:text-[#C5A059] transition-colors block mt-0.5"
                  >
                    {COMPANY_DETAILS.email}
                  </a>
                  <p className="text-xs text-slate-600 mt-1">
                    Formal RFPs, developer correspondence, and institutional mandates.
                  </p>
                </div>
              </div>

              {/* Instagram Channel */}
              <a
                id="contact-instagram-card"
                href={COMPANY_DETAILS.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-5 rounded-2xl bg-[#F8F9FA] border border-slate-200 border-b-4 border-b-[#0D3823] hover:border-[#C5A059] flex items-start gap-4 shadow-sm transition-all group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-[#0D3823] text-[#E6C687] border border-[#C5A059]/40 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  <Instagram className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold block">
                    Official Social Desk
                  </span>
                  <span className="text-base font-bold text-[#0D3823] group-hover:text-[#C5A059] transition-colors block mt-0.5">
                    Follow us on Instagram
                  </span>
                  <p className="text-xs text-slate-600 mt-1">
                    Follow <strong className="text-[#0D3823] font-semibold">{COMPANY_DETAILS.instagramHandle}</strong> for exclusive project walkthroughs and architecture highlights.
                  </p>
                </div>
              </a>
            </div>

            {/* Office Locations */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0D3823] mb-3 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C5A059]" />
                Private Advisory Suites
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COMPANY_DETAILS.offices.map((office, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-[#F8F9FA] border border-slate-200 text-xs">
                    <span className="font-bold text-[#0D3823] block mb-1">{office.city}</span>
                    <span className="text-slate-600 leading-relaxed block">{office.address}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Direct WhatsApp Inquiry Form */}
          <div className="lg:col-span-6 bg-[#F8F9FA] border border-slate-200 border-b-4 border-b-[#0D3823] rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div>
                <h3 className="text-xl sm:text-2xl font-serif-luxury font-bold text-[#0D3823]">
                  Direct Advisory Request
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pre-fills and connects directly to {COMPANY_DETAILS.name} on WhatsApp
                </p>
              </div>
              <span className="p-2 rounded-lg bg-[#0D3823] text-[#E6C687]">
                <ShieldCheck className="w-5 h-5" />
              </span>
            </div>

            {submittedWhatsappUrl ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-lg font-serif-luxury font-bold text-[#0D3823]">
                    Enquiry Saved Successfully!
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700">
                    Your details have been received by the {COMPANY_DETAILS.name} advisory desk. You
                    can also continue directly on WhatsApp below.
                  </p>
                </div>
                <div className="flex flex-col gap-2.5">
                  <a
                    href={submittedWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider shadow-md transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Continue on WhatsApp ({COMPANY_DETAILS.phoneDisplay})</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedWhatsappUrl(null)}
                    className="text-xs font-bold text-[#0D3823] underline cursor-pointer"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDirectEnquirySubmit} className="space-y-4">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                {submitError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#0D3823] font-bold mb-1.5">
                    Your Name <span className="text-amber-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Vikramaditya Oberoi"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:border-[#C5A059]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#0D3823] font-bold mb-1.5">
                      Mobile / WhatsApp <span className="text-amber-600">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#0D3823] font-bold mb-1.5">
                      Email <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="client@example.com"
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#0D3823] font-bold mb-1.5">
                    Interest Category
                  </label>
                  <select
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:border-[#C5A059] cursor-pointer"
                  >
                    <option value="Agricultural Farmland, Fields & Country Estates (Pench, Katol, Umred)">Agricultural Farmland, Fields &amp; Country Estates (Pench, Katol, Umred)</option>
                    <option value="Gated Sanctioned Plots (MIHAN, Hingna, Besa, Samruddhi)">Gated Sanctioned Plots (MIHAN, Hingna, Besa, Samruddhi)</option>
                    <option value="Arya Nagar & Zhingabai Takli Residential Plots">Arya Nagar &amp; Zhingabai Takli Residential Plots</option>
                    <option value="Byramji Town & Sadar Private Manors">Byramji Town &amp; Sadar Private Manors</option>
                    <option value="Civil Lines Grand Sky Penthouses">Civil Lines Grand Sky Penthouses</option>
                    <option value="Ramdaspeth Luxury High-Rise Residences">Ramdaspeth Luxury High-Rise Residences</option>
                    <option value="Dharampeth Garden Duplexes">Dharampeth Garden Duplexes</option>
                    <option value="Seminary Hills Forest Ridge Villas">Seminary Hills Forest Ridge Villas</option>
                    <option value="Confidential Nagpur HNI Asset Acquisition">Confidential Nagpur HNI Asset Acquisition</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#0D3823] font-bold mb-1.5">
                    Specific Requirements or Preferred Timing
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g., Looking for a residential plot or agricultural land near Nagpur."
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:border-[#C5A059]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting || !name.trim() || !phone.trim()}
                    className="w-full flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MessageSquare className="w-4 h-4" />
                    )}
                    <span>
                      {isSubmitting
                        ? 'Submitting Enquiry...'
                        : `Submit Enquiry (${COMPANY_DETAILS.phoneDisplay})`}
                    </span>
                  </button>
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={onOpenBooking}
                    className="text-xs text-slate-600 hover:text-[#0D3823] underline font-medium cursor-pointer transition-colors"
                  >
                    Or click here to book a formal Site Visit appointment with Date &amp; Time
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
