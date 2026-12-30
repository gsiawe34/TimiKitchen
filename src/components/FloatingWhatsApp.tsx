import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildGeneralWhatsAppUrl } from '../services/whatsapp';

export function FloatingWhatsApp() {
  return (
    <a
      href={buildGeneralWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Timi's Kitchen on WhatsApp"
      className="fixed bottom-5 right-5 z-30 group inline-flex items-center gap-2.5 h-13 px-4 rounded-full bg-[#1F7A4D] text-white shadow-lg hover:bg-[#19653F] transition-all duration-150 hover:-translate-y-0.5"
    >
      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline text-sm font-medium whitespace-nowrap">
        WhatsApp
      </span>
    </a>
  );
}
