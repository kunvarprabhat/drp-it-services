import type {
  BlogPost,
  CareerOpening,
  CompanyProfile,
  IndustryItem,
  PortfolioItem,
  PricingTier,
  ServiceItem,
  TestimonialItem,
} from '@/types/website';

export const SOCIAL_LINKS = {
  linkedin: 'https://www.linkedin.com/company/drpits/',
  instagram: 'https://www.instagram.com/drpits.in',
  facebook: 'https://www.facebook.com/profile.php?id=61566950137697',
  youtube: 'https://www.youtube.com/@drpits_in',
} as const;

export const COMPANY_INFO: CompanyProfile = {
  name: 'DRP IT Services',
  tagline: 'All-in-One Technology, Cloud & Digital Solutions',
  email: 'contact@drpits.com',
  phone: '+91 98765 43210',
  whatsapp: '919876543210',
  location: 'India — Serving Clients Worldwide',
  hours: 'Mon – Sat, 9:30 AM – 7:30 PM IST (24/7 Enterprise SLA)',
  stats: [
    { label: 'Code Ownership', value: '100%' },
    { label: 'Sprint Visibility', value: 'Weekly' },
    { label: 'Architecture', value: 'Full-Stack' },
    { label: 'Support Model', value: 'Dedicated' },
  ],
};

export const SERVICES_DATA: ServiceItem[] = [
  {
    id: 'web-app-dev',
    slug: 'web-and-mobile-app-development',
    title: 'Web & Mobile App Development',
    category: 'IT & Software',
    shortDescription:
      'Custom Next.js, React, Angular, and mobile applications built for speed, security, and scale.',
    fullDescription:
      'We architect and engineer high-performance web applications, customer portals, and cross-platform mobile apps tailored to your exact workflows and business goals.',
    timeline: '4 – 10 Weeks',
    features: ['Full-Stack Web Apps', 'Android & iOS Apps', 'Custom ERP / CRM', 'API Integrations'],
    deliverables: ['UI/UX Architecture', 'Production Source Code', 'Automated Testing', 'Deployment & Handover'],
  },
  {
    id: 'cloud-devops',
    slug: 'cloud-devops-and-cybersecurity',
    title: 'Cloud, DevOps & Cybersecurity',
    category: 'Cloud & AI',
    shortDescription:
      'Reliable cloud infrastructure, CI/CD automation, and security hardening for modern teams.',
    fullDescription:
      'Move from fragile manual deployments to resilient cloud infrastructure on AWS, Azure, or GCP with automated backups, zero-downtime CI/CD pipelines, and security monitoring.',
    timeline: '2 – 6 Weeks',
    features: ['AWS / Azure / GCP', 'Docker & Kubernetes', 'Automated Backups', 'Security Audits'],
    deliverables: ['Infrastructure as Code', 'CI/CD Pipelines', 'Monitoring & Alerts', 'Security Hardening Report'],
  },
  {
    id: 'ai-automation',
    slug: 'ai-chatbots-and-workflow-automation',
    title: 'AI Chatbots & Workflow Automation',
    category: 'Cloud & AI',
    shortDescription:
      'Smart assistants, document processing, and business process automation to save hours daily.',
    fullDescription:
      'Automate repetitive lead qualification, WhatsApp customer support, invoice parsing, and CRM syncs with reliable, human-in-the-loop workflow automation.',
    timeline: '2 – 5 Weeks',
    features: ['Custom AI Agents', 'WhatsApp & Web Bots', 'Data Analytics', 'Lead Qualification'],
    deliverables: ['Bot & Webhook Setup', 'CRM Integration', 'Admin Analytics View', 'Team Training'],
  },
  {
    id: 'digital-growth',
    slug: 'digital-marketing-and-brand-growth',
    title: 'Digital Marketing & Brand Growth',
    category: 'Digital & Marketing',
    shortDescription:
      'Result-driven SEO, performance ads, social media, and conversion-focused brand strategy.',
    fullDescription:
      'Drive qualified traffic and measurable revenue with technical SEO, landing page optimization, and targeted Meta & Google Ads campaigns.',
    timeline: 'Ongoing / Monthly',
    features: ['SEO & Content', 'Meta & Google Ads', 'UI/UX & Branding', 'Lead Generation'],
    deliverables: ['Technical SEO Audit', 'Ad Creative & Funnels', 'Conversion Tracking', 'Monthly ROI Reports'],
  },
  {
    id: 'ecommerce-solutions',
    slug: 'ecommerce-and-payment-platforms',
    title: 'E-Commerce & Payment Platforms',
    category: 'Business Solutions',
    shortDescription:
      'End-to-end online stores with inventory, shipping, GST billing, and payment gateway setup.',
    fullDescription:
      'Launch fast, conversion-focused D2C stores and B2B ordering portals with Razorpay/Stripe checkout, shipping automation, and GST-ready invoicing.',
    timeline: '3 – 8 Weeks',
    features: ['Custom Storefronts', 'Multi-Vendor Portals', 'Payment Gateways', 'Order Tracking'],
    deliverables: ['Storefront & Admin', 'Payment & Shipping Sync', 'GST Invoice Templates', 'Speed Optimization'],
  },
  {
    id: 'it-consulting',
    slug: 'dedicated-tech-teams-and-consulting',
    title: 'Dedicated Tech Teams & Consulting',
    category: 'Business Solutions',
    shortDescription:
      'On-demand engineers, architecture reviews, and long-term maintenance for growing businesses.',
    fullDescription:
      'Scale your engineering capacity immediately with vetted full-stack developers, technical architects, and 24/7 SLA support.',
    timeline: 'Flexible Retainer',
    features: ['Dedicated Developers', 'System Architecture', 'Legacy Modernization', '24/7 SLA Support'],
    deliverables: ['Weekly Sprint Demos', 'Code Ownership', 'Architecture Reviews', 'Priority Support Desk'],
  },
];

export const PORTFOLIO_DATA: PortfolioItem[] = [
  {
    id: 'medflow-erp',
    slug: 'unified-healthcare-and-clinic-erp',
    title: 'Multi-Branch Clinic & Lab Management Blueprint',
    client: 'Solution Blueprint • Healthcare',
    category: 'Custom Portals & Cloud',
    summary:
      'End-to-end patient booking, lab reporting, GST billing, and staff attendance architecture designed for multi-branch clinics.',
    challenge:
      'Multi-branch clinics often struggle with disconnected spreadsheets for appointments, lab reports, and branch billing.',
    solution:
      'DRP IT Services architects a centralized cloud portal with role-based access, automated GST invoicing, and real-time branch reporting.',
    impact: 'Unified multi-branch billing & zero manual sheet reconciliation',
    stack: ['Next.js', 'Node.js', 'PostgreSQL', 'AWS'],
  },
  {
    id: 'vastra-commerce',
    slug: 'omnichannel-d2c-fashion-storefront',
    title: 'Omnichannel D2C Commerce Blueprint',
    client: 'Solution Blueprint • Retail',
    category: 'E-Commerce & Growth',
    summary:
      'High-conversion storefront architecture with Razorpay checkout, shipping sync, WhatsApp order alerts, and technical SEO.',
    challenge:
      'Slow legacy store pages and manual order confirmation reduce mobile checkout conversions.',
    solution:
      'We engineer a fast React/Next.js storefront with instant product filtering, automated shipping labels, and WhatsApp order tracking.',
    impact: 'Fast mobile checkout & automated order-to-dispatch sync',
    stack: ['React', 'Tailwind CSS', 'Express', 'Razorpay'],
  },
  {
    id: 'finassist-ai',
    slug: 'ai-whatsapp-lead-and-support-agent',
    title: 'Automated Lead & Support Workflow Blueprint',
    client: 'Solution Blueprint • Advisory',
    category: 'Automation & APIs',
    summary:
      'Automated WhatsApp workflow that qualifies client inquiries, collects documents, and routes leads directly to your CRM.',
    challenge:
      'High inquiry volume outside business hours leads to missed opportunities and slow response times.',
    solution:
      'We deploy a 24/7 WhatsApp workflow that captures requirements, answers FAQs, and routes qualified leads straight to advisors.',
    impact: 'Instant 24/7 lead capture & structured CRM routing',
    stack: ['TypeScript', 'Next.js', 'WhatsApp API', 'Webhooks'],
  },
];

export const INDUSTRIES_DATA: IndustryItem[] = [
  {
    id: 'healthcare',
    name: 'Healthcare & Diagnostics',
    summary: 'Patient portals, lab report automation, multi-branch clinic ERPs, and appointment systems.',
    solutions: ['Clinic & Lab ERP', 'Patient Booking Portals', 'WhatsApp Report Delivery'],
  },
  {
    id: 'retail',
    name: 'E-Commerce & D2C Retail',
    summary: 'High-speed storefronts, inventory & warehouse sync, payment gateways, and growth marketing.',
    solutions: ['Custom Storefronts', 'GST & Inventory Sync', 'Conversion SEO'],
  },
  {
    id: 'fintech',
    name: 'Finance & Advisory',
    summary: 'Secure client onboarding, document collection, compliance workflows, and lead automation.',
    solutions: ['Client Portals', 'Automated KYC Flows', 'WhatsApp Lead Qualification'],
  },
  {
    id: 'education',
    name: 'Education & EdTech',
    summary: 'Learning management platforms, fee billing, student portals, and admission lead funnels.',
    solutions: ['LMS & Student Portals', 'Fee & Receipt Automation', 'Admission CRM'],
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing & Logistics',
    summary: 'Vendor portals, purchase order tracking, dispatch dashboards, and ERP modernization.',
    solutions: ['Vendor & PO Management', 'Dispatch Tracking', 'Legacy Migration'],
  },
  {
    id: 'startups',
    name: 'SaaS & Growing Startups',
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
