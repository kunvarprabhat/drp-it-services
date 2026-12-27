import { WhatsAppIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

export default function FloatingWhatsAppButton() {
  const url = `https://wa.me/${COMPANY_INFO.whatsapp}?text=${encodeURIComponent(
    'Hi DRP IT Services! I would like to discuss a project.'
  )}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp with DRP IT Services"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
    >
      <WhatsAppIcon className="h-5 w-5" />
      <span className="hidden sm:inline">Chat with Us</span>
    </a>
  );
}
