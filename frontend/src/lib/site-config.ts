export const SITE_CONFIG = {
  name: 'DRP IT Services',
  domain: 'drpits.com',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://drpits.com',
  bookingUrl: process.env.NEXT_PUBLIC_BOOKING_URL || '/#contact',
  email: 'contact@drpits.com',
  emails: {
    ceo: 'ceo@drpits.com',
    info: 'info@drpits.com',
    contact: 'contact@drpits.com',
  },
  phone: '+91 88699 25907',
  whatsapp: '918869925907',
  location: '[Sector XX], Noida, Uttar Pradesh — Serving Pan-India & Global Clients',
  hours: 'Mon – Sat, 9:30 AM – 7:30 PM IST (24/7 Enterprise SLA)',
  compliance: {
    cin: '[YOUR_CIN_NUMBER]',
    udyam: '[YOUR_UDYAM_NUMBER]',
  },
  founder: {
    name: '[Founder Name]',
    title: 'Founder & Lead Architect',
    bio: 'Architecting scalable web, cloud, and automation systems for growing businesses across India and global markets. Focused on clean code, security, and predictable sprint delivery.',
    linkedin: 'https://www.linkedin.com/company/drpits/',
    avatar: '/drp-logo-mark.png',
  },
  social: {
    linkedin: 'https://www.linkedin.com/company/drpits/',
    instagram: 'https://www.instagram.com/drpits.in',
    facebook: 'https://www.facebook.com/profile.php?id=61566950137697',
    youtube: 'https://www.youtube.com/@drpits_in',
  },
} as const;
