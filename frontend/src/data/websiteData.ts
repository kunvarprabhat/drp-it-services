import { SITE_CONFIG } from '../lib/site-config.ts';
import { SERVICES_CATALOG } from '../lib/services-data.ts';
import type {
  BlogPost,
  CareerOpening,
  CompanyProfile,
  IndustryItem,
  PortfolioItem,
  PricingTier,
  TestimonialItem,
} from '@/types/website';

export const SOCIAL_LINKS = SITE_CONFIG.social;

export const COMPANY_INFO: CompanyProfile = {
  name: SITE_CONFIG.name,
  tagline: 'All-in-One Technology, Cloud & Digital Solutions',
  email: SITE_CONFIG.email,
  emails: SITE_CONFIG.emails,
  phone: SITE_CONFIG.phone,
  whatsapp: SITE_CONFIG.whatsapp,
  location: SITE_CONFIG.location,
  hours: SITE_CONFIG.hours,
  stats: [
    { label: 'Code Ownership', value: '100%' },
    { label: 'Sprint Visibility', value: 'Weekly' },
    { label: 'Architecture', value: 'Full-Stack' },
    { label: 'Support Model', value: 'Dedicated' },
  ],
};

export const SERVICES_DATA = SERVICES_CATALOG;

export const PORTFOLIO_DATA: PortfolioItem[] = [
  {
    id: 'iskcon-hamirpur',
    slug: 'iskcon-hamirpur-seva-puja-portal',
    title: 'ISKCON Hamirpur — Seva Donations & Online Puja Portal',
    client: 'ISKCON Hamirpur • Himachal Pradesh',
    category: 'Non-Profit & Donations',
    filterCategory: 'E-Commerce & Payments',
    formService: 'E-Commerce & Payment Platforms',
    liveUrl: 'https://iskconhamirpur.com/',
    logo: '/clients/iskcon-hamirpur.png',
    summary:
      'Custom spiritual center & donation platform for ISKCON Hamirpur featuring 7 seva donation categories (Anna Daan, Gau Seva, Gita Daan, Vidya Daan & more), online puja booking, daily temple timings, live darshan links, and festival updates.',
    challenge:
      'Devotees needed a simple, trustworthy digital destination to check daily arati timings, book online pujas, and contribute directly to specific temple seva programs.',
    solution:
      'DRP IT Services built a custom PHP portal with category-based seva donation flows, a floating quick-donate sidebar, online puja booking, event & festival pages, newsletter signup, and appointment/enquiry forms.',
    impact: '7 structured seva donation flows & online puja booking for devotees',
    impactMetric: 'Live Seva & Puja Portal',
    stack: ['Custom PHP', 'Online Donations', 'Puja Booking', 'Festival CMS'],
    architecture: [
      { stage: 'Client', label: 'Temple Site & Quick-Donate UI' },
      { stage: 'API', label: 'PHP Seva & Puja Flows' },
      { stage: 'Database', label: 'Donations & Enquiries' },
      { stage: 'Integrations', label: 'Payment, Video & Newsletter' },
    ],
    securityHighlights: [
      'Category-specific donation routing across 7 seva causes',
      'Online puja booking workflow with direct devotee enquiry forms',
      'Daily temple schedule bar with one-tap call and live watch links',
    ],
  },
  {
    id: 'cipc-paramedical-council',
    slug: 'cipc-paramedical-council-portal',
    title: 'CIPC Paramedical Council — Admission & Verification Portal',
    client: 'CIPC Paramedical Council • Varanasi, UP',
    category: 'Education & Healthcare',
    filterCategory: 'Enterprise ERP & Portals',
    formService: 'Web & Mobile App Development',
    liveUrl: 'https://cipcvns.org/#/',
    logo: '/clients/cipc-paramedical.png',
    summary:
      'Complete digital portal for an ISO 9001:2015 certified paramedical council covering online student admissions, registration, result verification, affiliated institute directory, and WhatsApp helpdesk.',
    challenge:
      'Managing admissions, student records, certificate verification, and affiliated center inquiries manually across courses like DMLT, BMLT, X-Ray, and OT Technology was slow and difficult to scale.',
    solution:
      'DRP IT Services built a unified SPA portal with online admission & registration forms, result verification lookup, notice ticker, course catalog, login portal, and integrated WhatsApp/enquiry support.',
    impact: 'Centralized admissions, result verification & 24/7 WhatsApp student helpdesk',
    impactMetric: 'Live Client Portal',
    stack: ['SPA Portal', 'Admission System', 'Result Verification', 'WhatsApp API'],
    architecture: [
      { stage: 'Client', label: 'Public Site & Login Portal' },
      { stage: 'API', label: 'Admissions & Verification Layer' },
      { stage: 'Database', label: 'Student & Center Records' },
      { stage: 'Integrations', label: 'WhatsApp Helpdesk & Maps' },
    ],
    securityHighlights: [
      'Structured online admission, registration & result verification workflows',
      'Dedicated affiliated institution directory & policy pages',
      'Role-based login entry for portal users and administrators',
    ],
  },
  {
    id: 'bholanath-ayurveda',
    slug: 'bholanath-ayurveda-ecommerce-store',
    title: 'Bholanath Ayurveda — Multi-Language E-Commerce & B2B Store',
    client: 'Bholanath Ayurveda • Chandauli, UP',
    category: 'E-Commerce & Payments',
    filterCategory: 'E-Commerce & Payments',
    formService: 'E-Commerce & Payment Platforms',
    liveUrl: 'https://bholanath.org/',
    logo: '/clients/bholanath-ayurveda.png',
    summary:
      'KVIC-registered, ISO 9001:2015 & GMP certified Ayurvedic manufacturer storefront featuring INR shopping cart, wishlist, product compare, 13-language translation, B2B distributorship inquiries, and WhatsApp support.',
    challenge:
      'Taking a traditional 1980-rooted Ayurvedic brand online required serving both regional D2C buyers in multiple Indian languages and pan-India wholesale/distributorship partners.',
    solution:
      'DRP IT Services delivered a WooCommerce-powered D2C & B2B storefront with department filtering, cart/wishlist/compare flows, multi-language switcher (13 languages), partner onboarding page, and floating WhatsApp support.',
    impact: 'Live D2C & B2B storefront across 13 Indian & global languages',
    impactMetric: 'Live E-Commerce Store',
    stack: ['WordPress', 'WooCommerce', 'Multi-Language', 'WhatsApp API'],
    architecture: [
      { stage: 'Client', label: 'D2C Store & 13-Lang UI' },
      { stage: 'API', label: 'WooCommerce Engine' },
      { stage: 'Database', label: 'Catalog & Customer Orders' },
      { stage: 'Integrations', label: 'WhatsApp, Maps & Policies' },
    ],
    securityHighlights: [
      'Complete e-commerce policy pages (Privacy, Returns, Shipping)',
      'Structured B2B distributorship, bulk order & drop-shipping intake',
      'Department-based catalog, product compare & wishlist support',
    ],
  },
  {
    id: 'sahyog-pranic-healing',
    slug: 'sahyog-pranic-healing-booking-ai-platform',
    title: 'Sahyog Pranic Healing — Booking Calendar & AI Assistant',
    client: 'Sahyog Pranic Healing • Saharanpur, UP & Global',
    category: 'AI & WhatsApp Automation',
    filterCategory: 'AI & WhatsApp Automation',
    formService: 'AI Chatbots & Workflow Automation',
    liveUrl: 'https://sahyogg.org/',
    logo: '/clients/sahyog-pranic.png',
    summary:
      'Wellness practice website with interactive 30-minute Discovery Call slot booking, AI Healing Assistant chat widget, Prosperity Quiz lead funnel, verified certifications gallery, and WhatsApp support.',
    challenge:
      'Managing distant healing inquiries, discovery call scheduling, and explaining healing services to global visitors manually over chat slowed down client onboarding.',
    solution:
      'DRP IT Services designed a serene, trust-focused multi-page site featuring an interactive date/time booking calendar, floating AI assistant widget, Prosperity Audit lead-capture flow, and direct WhatsApp handoff.',
    impact: 'Automated discovery-call slot booking & 24/7 AI + WhatsApp inquiry handling',
    impactMetric: 'Live Client Platform',
    stack: ['Booking Calendar', 'AI Chat Widget', 'Lead Funnel', 'WhatsApp API'],
    architecture: [
      { stage: 'Client', label: 'Wellness Site & Quiz UI' },
      { stage: 'API', label: 'Slot Booking & AI Chat' },
      { stage: 'Database', label: 'Leads & Appointments' },
      { stage: 'Integrations', label: 'WhatsApp & Email Funnel' },
    ],
    securityHighlights: [
      'Interactive date & time slot selection for 30-min video discovery calls',
      'Authentic practitioner credentials gallery with clear medical disclaimer',
      'Mobile-first performance with floating AI assistant & WhatsApp support',
    ],
  },
  {
    id: 'sahyog-and-support',
    slug: 'sahyog-and-support-bhu-donation-platform',
    title: 'Sahyog & Support (MMV, BHU) — Donation Platform',
    client: 'Sahyog & Support • MMV, BHU, Varanasi',
    category: 'Non-Profit & Donations',
    filterCategory: 'Enterprise ERP & Portals',
    formService: 'Web & Mobile App Development',
    liveUrl: 'https://sahyogandsupport.com/',
    logo: '/clients/sahyog-and-support.png',
    summary:
      'Charitable donation platform affiliated with Mahila Mahavidyalaya, Banaras Hindu University (MMV, BHU) connecting donors of reusable items (books, clothes, food aid, handicapped & electronic equipment) to verified needs.',
    challenge:
      'Coordinating item donations across books, clothing, food drives, and functioning equipment needed a structured online intake and login-protected management portal.',
    solution:
      'DRP IT Services developed a custom PHP donation portal with category-specific intake pages (Discarded Items & Human Charitable Trust), user/admin login portal, and newsletter updates.',
    impact: 'Structured community donation routing across 5+ social aid categories',
    impactMetric: 'Live BHU Initiative',
    stack: ['Custom PHP', 'Bootstrap', 'Login Portal', 'Newsletter'],
    architecture: [
      { stage: 'Client', label: 'Donor Site & Category Pages' },
      { stage: 'API', label: 'PHP Portal & Auth Flow' },
      { stage: 'Database', label: 'Donations & Subscribers' },
      { stage: 'Integrations', label: 'BHU Contact & Updates' },
    ],
    securityHighlights: [
      'Login-protected portal route for administrators and donors',
      'Organized category routing across food, books, clothes & equipment',
      'Verified institutional affiliation (MMV, Banaras Hindu University)',
    ],
  },
  {
    id: 'medflow-erp',
    slug: 'unified-healthcare-and-clinic-erp',
    title: 'Multi-Branch Clinic & Lab Management System',
    client: 'Healthcare • Multi-Branch ERP',
    category: 'Healthcare & Labs',
    filterCategory: 'Healthcare & Labs',
    formService: 'Web & Mobile App Development',
    summary:
      'End-to-end patient booking, lab reporting, GST billing, and staff attendance architecture designed for multi-branch clinics.',
    challenge:
      'Multi-branch clinics often struggle with disconnected spreadsheets for appointments, lab reports, and branch billing.',
    solution:
      'DRP IT Services architects a centralized cloud portal with role-based access, automated GST invoicing, and real-time branch reporting.',
    impact: 'Unified multi-branch billing & zero manual sheet reconciliation',
    impactMetric: 'Zero Manual Reconciliation',
    stack: ['Next.js', 'Node.js', 'PostgreSQL', 'AWS'],
    architecture: [
      { stage: 'Client', label: 'Next.js Branch Portal' },
      { stage: 'API', label: 'Node.js REST API' },
      { stage: 'Database', label: 'PostgreSQL Multi-Tenant' },
      { stage: 'Integrations', label: 'WhatsApp Reports & GST' },
    ],
    securityHighlights: [
      'Role-based access for doctors, lab techs & admins',
      'Encrypted patient report links with expiry',
      'Automated daily cloud backups on AWS',
    ],
  },
];

export const INDUSTRIES_DATA: IndustryItem[] = [
  {
    id: 'healthcare',
    name: 'Doctors, Clinics & Labs',
    badge: 'Healthcare Ready',
    timeline: '2 – 4 Weeks',
    summary: 'Appointment booking, patient portals, lab report automation, and multi-branch clinic workflows.',
    solutions: ['Online Appointment Booking', 'Clinic & Lab ERP', 'WhatsApp Report Delivery'],
  },
  {
    id: 'education',
    name: 'Schools & Coaching Institutes',
    badge: 'EdTech & Campus',
    timeline: '2 – 5 Weeks',
    summary: 'Online admission forms, fee collection with receipts, student portals, and attendance tracking.',
    solutions: ['Online Admission & CRM', 'Fee & Receipt Automation', 'Student & Parent Portals'],
  },
  {
    id: 'retail',
    name: 'E-Commerce & Local Retail',
    badge: 'Storefront + GST',
    timeline: '2 – 4 Weeks',
    summary: 'High-speed online stores, product catalogs, Razorpay/UPI checkout, and inventory sync.',
    solutions: ['Custom Online Storefront', 'GST & Inventory Sync', 'Conversion SEO & Analytics'],
  },
  {
    id: 'hospitality',
    name: 'Hotels, Travel & Service Businesses',
    badge: 'Booking & Leads',
    timeline: '1 – 3 Weeks',
    summary: 'Room & tour booking engines, instant WhatsApp inquiry capture, and local search visibility.',
    solutions: ['Room & Tour Booking', 'WhatsApp Lead Capture', 'Local SEO & Speed'],
  },
  {
    id: 'ngo',
    name: 'NGOs, Trusts & Foundations',
    badge: 'Impact & Donations',
    timeline: '1 – 3 Weeks',
    summary: 'Secure online donation portals, automated receipt generation, and volunteer & event pages.',
    solutions: ['Online Donation Gateway', 'Automated 80G Receipts', 'Volunteer & Event Portals'],
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing & Logistics',
    badge: 'Enterprise B2B',
    timeline: '4 – 8 Weeks',
    summary: 'Vendor portals, purchase order tracking, dispatch dashboards, and legacy ERP modernization.',
    solutions: ['Vendor & PO Management', 'Dispatch Tracking', 'Legacy .NET / SQL Migration'],
  },
  {
    id: 'fintech',
    name: 'Finance, CA & Advisory Firms',
    badge: 'Compliance Ready',
    timeline: '2 – 4 Weeks',
    summary: 'Secure client onboarding, document collection, compliance workflows, and lead automation.',
    solutions: ['Client Document Portals', 'Automated KYC Flows', 'WhatsApp Lead Qualification'],
  },
  {
    id: 'startups',
    name: 'SaaS & Growing Startups',
    badge: 'MVP to Scale',
    timeline: '3 – 6 Weeks',
    summary: 'MVP engineering, scalable cloud infrastructure, and dedicated product development squads.',
    solutions: ['Rapid MVP Launch', 'AWS / Docker DevOps', 'Dedicated Engineers'],
  },
];

export const CAREERS_DATA: CareerOpening[] = [
  {
    id: 'job-fullstack',
    title: 'Senior Full-Stack Engineer (Next.js / Node.js)',
    department: 'Engineering',
    location: 'Remote / Hybrid (India)',
    type: 'Full-Time',
    experience: '3–6 Years',
  },
  {
    id: 'job-cloud',
    title: 'Cloud & DevOps Engineer (AWS / Docker)',
    department: 'Cloud & Infrastructure',
    location: 'Remote / Hybrid (India)',
    type: 'Full-Time',
    experience: '2–5 Years',
  },
  {
    id: 'job-uiux',
    title: 'Product & UI/UX Designer',
    department: 'Design',
    location: 'Remote (India)',
    type: 'Full-Time',
    experience: '2–4 Years',
  },
];

export const BLOG_DATA: BlogPost[] = [
  {
    id: 'blog-1',
    slug: 'why-growing-businesses-need-custom-erp',
    title: 'When Should a Growing Business Move from Spreadsheets to Custom ERP?',
    category: 'Business Systems',
    date: 'December 2026',
    readTime: '4 min read',
    author: 'DRP IT Services Engineering Team',
    excerpt:
      'Discover the 5 clear signs that manual spreadsheets are slowing down your billing, inventory, and team coordination.',
    content: [
      'Most businesses start with spreadsheets because they are fast and familiar. However, once you cross 15+ team members or multiple branches, copy-paste errors and version conflicts start costing real money.',
      'A lightweight, custom-built ERP connects sales, invoicing, staff attendance, and reporting in one source of truth—without forcing your team into bloated enterprise software.',
      'At DRP IT Services, we build modular web portals that fit your exact workflow and scale as your business grows.',
    ],
  },
  {
    id: 'blog-2',
    slug: 'whatsapp-automation-for-indian-smes',
    title: 'How WhatsApp Workflow Automation Cuts Lead Response Time to Seconds',
    category: 'Automation',
    date: 'December 2026',
    readTime: '3 min read',
    author: 'DRP IT Services Automation Team',
    excerpt:
      'Learn how businesses qualify inquiries, share brochures, and book consultations automatically on WhatsApp 24/7.',
    content: [
      'Customers today expect an immediate reply. Waiting 4 hours to answer a quote inquiry often means losing the deal to a faster competitor.',
      'By connecting official WhatsApp APIs with your website contact form and CRM, every new inquiry gets an instant, helpful response and lands cleanly in your sales pipeline.',
    ],
  },
];

export const TESTIMONIALS_DATA: TestimonialItem[] = [
  {
    id: 't1',
    name: 'Jitendra Narayan Sharma',
    role: 'Managing Director',
    company: 'Bholanath Ayurveda',
    quote:
      'Taking our Ayurvedic brand online with multi-language support and B2B distributorship inquiries made it much easier for customers and partners across India to reach us.',
    rating: 5,
  },
  {
    id: 't2',
    name: 'Deepak Kumar',
    role: 'Founder & Practitioner',
    company: 'Sahyog Pranic Healing',
    quote:
      'The interactive discovery-call booking calendar, AI chat assistant, and WhatsApp support streamlined how we manage global healing inquiries every day.',
    rating: 5,
  },
  {
    id: 't3',
    name: 'CIPC Management Team',
    role: 'Administration',
    company: 'CIPC Paramedical Council',
    quote:
      'Having online admissions, student registration, result verification, and affiliated institute listings together on one portal simplified our entire workflow.',
    rating: 5,
  },
];

export const PRICING_DATA: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter Launch',
    tagline: 'Ideal for startups & local businesses going digital',
    price: '₹24,999',
    period: 'one-time',
    features: [
      'Custom Responsive Website (up to 6 pages)',
      'SEO-Ready Architecture & Fast Load Speed',
      'Contact Form + WhatsApp Lead Integration',
      'SSL, Domain & Hosting Setup',
      '30 Days Free Maintenance',
    ],
    cta: 'Get a Free Quote',
  },
  {
    id: 'growth',
    name: 'Business Growth',
    tagline: 'Full-stack web app, e-commerce or custom portal',
    price: '₹69,999',
    period: 'starting at',
    popular: true,
    features: [
      'Custom Next.js / React Web App + REST API',
      'Admin Dashboard & Database Setup',
      'Payment Gateway & Email/WhatsApp Alerts',
      'Cloud Deployment + Automated Backups',
      '90 Days Priority Support & Analytics',
    ],
    cta: 'Book a Free 15-Min Call',
  },
  {
    id: 'enterprise',
    name: 'Enterprise & Custom',
    tagline: 'Dedicated team, custom software, cloud & automation',
    price: 'Custom',
    period: 'retainer / project',
    features: [
      'Full Custom Software / CRM / Multi-Vendor Platform',
      'Workflow & WhatsApp Automation',
      'AWS / Azure DevOps & Security Hardening',
      'Dedicated Engineers & Weekly Sprints',
      '24/7 SLA Support & Monitoring',
    ],
    cta: 'Book a Free 15-Min Call',
  },
];
