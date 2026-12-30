import React, { useState } from 'react';
import { CheckCircle2, Clock, MapPin, MessageCircle } from 'lucide-react';
import { BUSINESS_SETTINGS } from '../config/business';
import {
  buildGeneralWhatsAppUrl,
  buildInquiryWhatsAppMessage,
  buildWhatsAppUrl,
} from '../services/whatsapp';
import type { ContactInquiryData } from '../types/domain';

const INITIAL_INQUIRY: ContactInquiryData = {
  name: '',
  phone: '',
  message: '',
};

export function ContactPage() {
  const [form, setForm] = useState<ContactInquiryData>(INITIAL_INQUIRY);
  const [error, setError] = useState<string | null>(null);
  const [readyWhatsAppUrl, setReadyWhatsAppUrl] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      setError('Please complete your name, phone number, and message.');
      return;
    }
    setError(null);
    const formatted = buildInquiryWhatsAppMessage(form);
    setReadyWhatsAppUrl(buildWhatsAppUrl(formatted));
  };

  return (
    <div className="bg-cream-100 pb-20">
      {/* Header Banner */}
      <section className="bg-burgundy-900 text-cream-50 py-14 sm:py-20 border-b border-gold-600/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs sm:text-sm font-medium text-gold-300 tracking-wide">
            Contact Us
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-balance">
            Get in Touch with Timi&apos;s Kitchen
          </h1>
          <p className="text-base text-cream-200/85 max-w-2xl leading-relaxed">
            Have a question about today&apos;s dishes, event trays, pickup, or delivery within Yenagoa? Reach our kitchen directly on WhatsApp.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Contact Details Column */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-burgundy-900">
                Kitchen Details
              </h2>
              <p className="text-sm text-espresso-700 leading-relaxed">
                {BUSINESS_SETTINGS.serviceNote}
              </p>
            </div>

            <div className="space-y-6 pt-6 border-t border-cream-300">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-burgundy-900 text-gold-300 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-espresso-900">
                    Location
                  </h3>
                  <p className="text-sm text-espresso-700 mt-1">
                    {BUSINESS_SETTINGS.location}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-burgundy-900 text-gold-300 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-espresso-900">
                    WhatsApp Order &amp; Inquiries
                  </h3>
                  <a
                    href={buildGeneralWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-sm font-medium text-spice-700 hover:text-burgundy-900 mt-1 tabular-nums"
                  >
                    {BUSINESS_SETTINGS.whatsappDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-burgundy-900 text-gold-300 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-espresso-900">
                    Operating Hours
                  </h3>
                  <p className="text-sm text-espresso-700 mt-1">
                    {BUSINESS_SETTINGS.openingHours ??
                      'To be confirmed — please message us on WhatsApp for current kitchen hours.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <a
                href={buildGeneralWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1F7A4D] text-white text-sm font-semibold hover:bg-[#19653F] transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Start WhatsApp Chat</span>
              </a>
            </div>
          </div>

          {/* Inquiry Form Column */}
          <div className="lg:col-span-7">
            <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 sm:p-8">
              {readyWhatsAppUrl ? (
                <div className="text-center py-8 space-y-5">
                  <div className="w-14 h-14 rounded-full bg-gold-100 text-burgundy-900 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h3 className="font-display text-2xl font-semibold text-burgundy-900">
                      Message Prepared
                    </h3>
                    <p className="text-sm text-espresso-700 leading-relaxed">
                      Your inquiry is ready to send directly to {BUSINESS_SETTINGS.name} on WhatsApp ({BUSINESS_SETTINGS.whatsappDisplay}).
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <a
                      href={readyWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1F7A4D] text-white text-sm font-semibold hover:bg-[#19653F] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Send via WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setForm(INITIAL_INQUIRY);
                        setReadyWhatsAppUrl(null);
                      }}
                      className="min-h-[46px] px-5 py-2.5 rounded-lg border border-cream-300 text-espresso-700 text-sm font-medium hover:bg-cream-200 transition-colors cursor-pointer"
                    >
                      Write Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-2xl font-semibold text-burgundy-900">
                      Send a Message
                    </h2>
                    <p className="text-sm text-espresso-600">
                      Complete the form below to prepare a quick WhatsApp message to our team.
                    </p>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-sm text-burgundy-900 bg-burgundy-50 border border-burgundy-100 rounded-lg px-4 py-2.5"
                    >
                      {error}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-espresso-900 mb-1.5"
                      >
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="Enter your full name"
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-sm font-medium text-espresso-900 mb-1.5"
                      >
                        Phone / WhatsApp Number
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        placeholder="+234 ..."
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-espresso-900 mb-1.5"
                    >
                      How Can We Help?
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      value={form.message}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      placeholder="Ask about menu prices, dish availability, or ordering for delivery in Yenagoa..."
                      className="w-full p-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none resize-y"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[46px] px-7 py-2.5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer"
                  >
                    Prepare WhatsApp Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
