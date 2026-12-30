import {
  FacebookIcon,
  GitHubIcon,
  GoogleBusinessIcon,
  InstagramIcon,
  LinkedInIcon,
  WhatsAppIcon,
} from '@/components/Icons';
import { COMPANY_INFO, SOCIAL_LINKS } from '@/data/websiteData';

export default function SocialLinks() {
  const items = [
    {
      label: 'LinkedIn',
      href: SOCIAL_LINKS.linkedin,
      icon: <LinkedInIcon className="h-4 w-4" />,
    },
    {
      label: 'Instagram',
      href: SOCIAL_LINKS.instagram,
      icon: <InstagramIcon className="h-4 w-4" />,
    },
    {
      label: 'Facebook',
      href: SOCIAL_LINKS.facebook,
      icon: <FacebookIcon className="h-4 w-4" />,
    },
    {
      label: 'GitHub',
      href: SOCIAL_LINKS.github,
      icon: <GitHubIcon className="h-4 w-4" />,
    },
    {
      label: 'Google Business Profile',
      href: SOCIAL_LINKS.googleBusiness,
      icon: <GoogleBusinessIcon className="h-4 w-4" />,
    },
    {
      label: 'WhatsApp',
      href: `https://wa.me/${COMPANY_INFO.whatsapp}`,
      icon: <WhatsAppIcon className="h-4 w-4" />,
    },
  ];

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {items.map((item) => (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`DRP IT Services on ${item.label}`}
          title={item.label}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-[#3b8fd4]/70 hover:text-white"
        >
          {item.icon}
        </a>
      ))}
    </div>
  );
}
