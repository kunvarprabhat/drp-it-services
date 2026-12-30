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
    id: 'medflow-erp',
    slug: 'unified-healthcare-and-clinic-erp',
    title: 'Multi-Branch Clinic & Lab Management Blueprint',
    client: 'Solution Blueprint • Healthcare',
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
  {
    id: 'vastra-commerce',
    slug: 'omnichannel-d2c-fashion-storefront',
    title: 'Omnichannel D2C Commerce Blueprint',
    client: 'Solution Blueprint • Retail',
    category: 'E-Commerce & Payments',
    filterCategory: 'E-Commerce & Payments',
    formService: 'E-Commerce & Payment Platforms',
    summary:
      'High-conversion storefront architecture with Razorpay checkout, shipping sync, WhatsApp order alerts, and technical SEO.',
    challenge:
      'Slow legacy store pages and manual order confirmation reduce mobile checkout conversions.',
    solution:
      'We engineer a fast React/Next.js storefront with instant product filtering, automated shipping labels, and WhatsApp order tracking.',
    impact: 'Fast mobile checkout & automated order-to-dispatch sync',
    stack: ['React', 'Tailwind CSS', 'Express', 'Razorpay'],
    architecture: [
      { stage: 'Client', label: 'React / Next.js Store' },
      { stage: 'API', label: 'Express Order Engine' },
      { stage: 'Database', label: 'PostgreSQL Inventory' },
      { stage: 'Integrations', label: 'Razorpay & Shipping API' },
    ],
    securityHighlights: [
      'Server-side webhook payment signature verification',
      'Sub-1.5s Core Web Vitals mobile rendering',
      'GST-compliant invoice PDF generation',
    ],
  },
  {
    id: 'finassist-ai',
    slug: 'ai-whatsapp-lead-and-support-agent',
    title: 'Automated Lead & Support Workflow Blueprint',
    client: 'Solution Blueprint • Advisory',
    category: 'AI & WhatsApp Automation',
    filterCategory: 'AI & WhatsApp Automation',
    formService: 'AI Chatbots & Workflow Automation',
    summary:
      'Automated WhatsApp workflow that qualifies client inquiries, collects documents, and routes leads directly to your CRM.',
    challenge:
      'High inquiry volume outside business hours leads to missed opportunities and slow response times.',
    solution:
      'We deploy a 24/7 WhatsApp workflow that captures requirements, answers FAQs, and routes qualified leads straight to advisors.',
    impact: 'Instant 24/7 lead capture & structured CRM routing',
    stack: ['TypeScript', 'Next.js', 'WhatsApp API', 'Webhooks'],
    architecture: [
      { stage: 'Client', label: 'WhatsApp & Web Widget' },
      { stage: 'API', label: 'Webhook Orchestrator' },
      { stage: 'Database', label: 'Lead State Store' },
      { stage: 'Integrations', label: 'CRM & Email Alerts' },
    ],
    securityHighlights: [
      'Signed webhook validation & rate limiting',
      'Human handoff fallback for complex queries',
      'Full inquiry audit trail and timestamps',
    ],
  },
  {
    id: 'studio-erp',
    slug: 'photography-media-studio-erp',
    title: 'Photography & Media Studio ERP & Smart Photo Selection Portal',
    client: 'Solution Blueprint • Media & Events',
    category: 'Enterprise ERP & Portals',
    filterCategory: 'Enterprise ERP & Portals',
    formService: 'Web & Mobile App Development',
    summary:
      'Event booking, crew scheduling, GST billing, and password-protected client photo selection galleries with album proofing.',
    challenge:
      'Studios lose weeks collecting client photo selections over chats and tracking shoots, payments, and freelancers manually.',
    solution:
      'A unified ERP & gallery portal where clients shortlist photos online while teams manage shoots, invoices, and album production.',
    impact: 'Streamlined client proofing & real-time shoot tracking',
    stack: ['.NET Web API', 'Angular / React', 'MS SQL Server', 'Cloud Storage'],
    architecture: [
      { stage: 'Client', label: 'Studio Admin & Gallery' },
      { stage: 'API', label: '.NET Web API' },
      { stage: 'Database', label: 'MS SQL Server' },
      { stage: 'Integrations', label: 'CDN Thumbnails & Alerts' },
    ],
    securityHighlights: [
      'Signed gallery access tokens & watermark previews',
      'JWT auth with studio/client role isolation',
      'Structured relational ledger for shoot milestones',
    ],
  },
  {
    id: 'edtech-admission',
    slug: 'institutional-edtech-admission-fee-system',
    title: 'Institutional & EdTech Admission + Fee Management System',
    client: 'Solution Blueprint • Education',
    category: 'Enterprise ERP & Portals',
    filterCategory: 'Enterprise ERP & Portals',
    formService: 'Web & Mobile App Development',
    summary:
      'Online admission forms, document verification, installment fee collection, automated receipts, and student/admin dashboards.',
    challenge:
      'Institutes face long queues, manual receipt books, and reconciliation headaches during peak admission seasons.',
    solution:
      'A responsive self-service portal for students with online Razorpay payments, instant receipt PDFs, and live fee defaulters reporting.',
    impact: 'Paperless admissions & automated fee reconciliation',
    stack: ['Next.js', 'Node.js', 'PostgreSQL', 'Razorpay'],
    architecture: [
      { stage: 'Client', label: 'Student & Admin Portal' },
      { stage: 'API', label: 'Node.js API Layer' },
      { stage: 'Database', label: 'PostgreSQL Ledger' },
      { stage: 'Integrations', label: 'Razorpay & SMS / Email' },
    ],
    securityHighlights: [
      'Transactional fee ledger preventing duplicate charges',
      'Document upload validation & access-controlled storage',
      'Role-scoped dashboards for accountants & principals',
    ],
  },
  {
    id: 'manufacturing-vendor',
    slug: 'manufacturing-vendor-dispatch-tracking-portal',
    title: 'Manufacturing Vendor & Dispatch Tracking Portal',
    client: 'Solution Blueprint • Manufacturing',
    category: 'Enterprise ERP & Portals',
    filterCategory: 'Enterprise ERP & Portals',
    formService: 'Dedicated Tech Teams & Consulting',
    summary:
      'Purchase order workflows, vendor invoice matching, gate-pass dispatch logs, and automated WhatsApp shipment alerts.',
    challenge:
      'Delayed supplier updates and paper dispatch slips reduce plant visibility and cause avoidable fulfillment bottlenecks.',
    solution:
      'An enterprise .NET 10 portal giving procurement, warehouse, and vendors real-time PO status and instant dispatch notifications.',
    impact: 'End-to-end vendor visibility & faster dispatch clearance',
    stack: ['.NET 10', 'MS SQL Server', 'AWS', 'WhatsApp Alerts'],
    architecture: [
      { stage: 'Client', label: 'Vendor & Plant Portal' },
      { stage: 'API', label: '.NET 10 Web API' },
      { stage: 'Database', label: 'MS SQL Server' },
      { stage: 'Integrations', label: 'AWS & WhatsApp Alerts' },
    ],
    securityHighlights: [
      'OWASP-hardened endpoints with strict RBAC',
      'Immutable audit logs for PO & dispatch updates',
      'SSL/TLS encryption and automated AWS snapshots',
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
    name: 'Rajesh Sharma',
    role: 'Founder & Director',
    company: 'MedFlow Diagnostics',
    quote:
      'DRP IT Services replaced three separate vendors for us. Their team built our entire ERP and cloud setup on time with rock-solid support.',
    rating: 5,
  },
  {
    id: 't2',
    name: 'Ananya Verma',
    role: 'Co-Founder',
    company: 'Vastra Collective',
    quote:
      'From store design to payment gateway and performance ads, DRP IT Services handled everything seamlessly. Our conversion rate doubled.',
    rating: 5,
  },
  {
    id: 't3',
    name: 'Vikram Patel',
    role: 'Operations Head',
    company: 'FinServe Advisory',
    quote:
      'Their WhatsApp automation completely transformed how we capture and qualify leads. Super responsive and transparent team.',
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
    cta: 'Choose Starter',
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
    cta: 'Start Growth Plan',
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
    cta: 'Book Consultation',
  },
];
