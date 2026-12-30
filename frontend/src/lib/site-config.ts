export const SITE_CONFIG = {
  name: 'DRP IT Services',
  domain: 'drpits.com',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://drpits.com',
  email: 'contact@drpits.com',
  emails: {
    ceo: 'ceo@drpits.com',
    info: 'info@drpits.com',
    contact: 'contact@drpits.com',
  },
  phone: '+91 88699 25907',
  whatsapp: '918869925907',
  location: 'Noida / Delhi NCR — Serving Pan-India & Global Clients',
  hours: 'Mon – Sat, 9:30 AM – 7:30 PM IST (24/7 Enterprise SLA)',
  social: {
    linkedin: 'https://www.linkedin.com/company/drpits/',
    instagram: 'https://www.instagram.com/drpits.in',
    facebook: 'https://www.facebook.com/profile.php?id=61566950137697',
    youtube: 'https://www.youtube.com/@drpits_in',
  },
} as const;
