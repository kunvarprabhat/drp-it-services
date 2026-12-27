export interface ServiceUseCase {
  industry: string;
  title: string;
  description: string;
}

export interface ServiceFaq {
  id: string;
  question: string;
  answer: string;
}

export interface ServiceDetail {
  id: string;
  slug: string;
  title: string;
  category: 'IT & Software' | 'Digital & Marketing' | 'Cloud & AI' | 'Business Solutions';
  timeline: string;
  startingPrice: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  overview: string;
  features: string[];
  deliverables: string[];
  techStack: string[];
  useCases: ServiceUseCase[];
  processSteps: { step: string; title: string; detail: string }[];
  faqs: ServiceFaq[];
}

export const SERVICES_CATALOG: ServiceDetail[] = [
  {
    id: 'web-app-dev',
    slug: 'web-mobile-app-development',
    title: 'Web & Mobile App Development',
    category: 'IT & Software',
    timeline: '4 – 10 Weeks',
    startingPrice: '₹69,999',
    tagline: 'Custom web applications, enterprise portals, and mobile apps engineered for scale.',
    shortDescription:
      'Custom Next.js, React, Angular, and mobile applications built for speed, security, and scale.',
    fullDescription:
      'We architect and engineer high-performance web applications, customer portals, and cross-platform mobile apps tailored to your exact workflows and business goals.',
    overview:
      'From high-converting customer web apps to multi-branch internal portals and mobile experiences, we deliver clean TypeScript and .NET architectures with full source code ownership, automated quality checks, and long-term maintainability.',
    features: ['Full-Stack Web Apps', 'Android & iOS Apps', 'Custom ERP / CRM', 'API Integrations'],
    deliverables: [
      'System & UI/UX Architecture Blueprint',
      'Responsive Frontend (Next.js / React / Angular)',
      'REST API Layer (Node.js or .NET Web API)',
      'Database Schema & Migrations (PostgreSQL / MS SQL Server)',
      'Role-Based Auth, Testing & Security Hardening',
      'Cloud Deployment, Documentation & Full Source Code',
    ],
    techStack: ['Next.js & React', 'Angular', 'TypeScript', '.NET Web API', 'Node.js', 'MS SQL Server', 'PostgreSQL'],
    useCases: [
      {
        industry: 'Healthcare & Labs',
        title: 'Multi-Branch Clinic & Lab Portal',
        description: 'Patient booking, test report uploads, GST billing, and branch-level access control.',
      },
      {
        industry: 'Media & Events',
        title: 'Studio ERP & Client Selection Gallery',
        description: 'Event scheduling, crew workflows, invoicing, and password-protected photo proofing.',
      },
      {
        industry: 'Education & EdTech',
        title: 'Admission & Fee Management Platform',
        description: 'Online applications, document verification, installment payments, and receipt PDFs.',
      },
    ],
    processSteps: [
      { step: '01', title: 'Discovery & Scope', detail: 'Workflow mapping, user roles, and technical specification.' },
      { step: '02', title: 'UI/UX & API Design', detail: 'Clickable wireframes, database schema, and endpoint contracts.' },
      { step: '03', title: 'Sprint Engineering', detail: 'Weekly staging demos with clean Git history and code reviews.' },
      { step: '04', title: 'QA & Launch', detail: 'Performance checks, SSL setup, and full handover with warranty.' },
    ],
    faqs: [
      {
        id: 'web-ip',
        question: 'Do we receive 100% ownership of the web or mobile app source code?',
        answer: 'Yes. Upon milestone completion, full repository access, build scripts, and IP rights transfer to you.',
      },
      {
        id: 'web-stack',
        question: 'Can you build with .NET Web API and MS SQL Server for enterprise requirements?',
        answer: 'Yes. We support both modern TypeScript/Node.js/PostgreSQL stacks and enterprise .NET Web API/Angular/MS SQL Server stacks.',
      },
      {
        id: 'web-mobile',
        question: 'Will the web application work seamlessly on mobile and tablet devices?',
        answer: 'Every interface is designed mobile-first with strict responsive layouts, fast Core Web Vitals, and accessible navigation.',
      },
    ],
  },
  {
    id: 'cloud-devops',
    slug: 'cloud-devops-cybersecurity',
    title: 'Cloud, DevOps & Cybersecurity',
    category: 'Cloud & AI',
    timeline: '2 – 6 Weeks',
    startingPrice: '₹39,999',
    tagline: 'Resilient cloud infrastructure, CI/CD automation, and security-first hardening.',
    shortDescription:
      'Reliable cloud infrastructure, CI/CD automation, and security hardening for modern teams.',
    fullDescription:
      'Move from fragile manual deployments to resilient cloud infrastructure on AWS, Azure, or GCP with automated backups, zero-downtime CI/CD pipelines, and security monitoring.',
    overview:
      'We design production cloud environments built for reliability, cost efficiency, and compliance—pairing containerized deployments with OWASP hardening, SSL/TLS enforcement, and automated disaster recovery.',
    features: ['AWS / Azure / GCP', 'Docker & Kubernetes', 'Automated Backups', 'Security Audits'],
    deliverables: [
      'Cloud Architecture & Cost Optimization Plan',
      'Dockerized Build & Runtime Configurations',
      'Automated CI/CD Deployment Pipelines',
      'SSL/TLS, Firewall & Security Header Hardening',
      'Automated Database Backup & Recovery Strategy',
      'Uptime Monitoring, Alerts & Runbook Docs',
    ],
    techStack: ['AWS', 'Docker', 'GitHub Actions', 'Linux & Nginx', 'PostgreSQL', 'MS SQL Server', 'OWASP'],
    useCases: [
      {
        industry: 'SaaS & Startups',
        title: 'Zero-Downtime CI/CD Modernization',
        description: 'Eliminate risky manual FTP/SSH deployments with automated staging and production pipelines.',
      },
      {
        industry: 'Manufacturing',
        title: 'Hybrid Enterprise Hosting & Backups',
        description: 'Secure SQL databases with automated snapshots, private VPC subnets, and strict RBAC.',
      },
      {
        industry: 'Institutional',
        title: 'Security & Compliance Hardening',
        description: 'CSP headers, OWASP vulnerability mitigation, rate limiting, and audit logging.',
      },
    ],
    processSteps: [
      { step: '01', title: 'Infra Audit', detail: 'Review existing servers, latency bottlenecks, and security gaps.' },
      { step: '02', title: 'Architecture Design', detail: 'Define VPC, storage, backup policies, and CI/CD stages.' },
      { step: '03', title: 'Provision & Harden', detail: 'Configure containers, secrets management, and TLS/headers.' },
      { step: '04', title: 'Verify & Monitor', detail: 'Load checks, rollback drills, and alert routing.' },
    ],
    faqs: [
      {
        id: 'cloud-aws',
        question: 'Which cloud providers do you support?',
        answer: 'We primarily deploy on AWS, Vercel, Azure, and managed Linux VPS environments based on your budget and workload.',
      },
      {
        id: 'cloud-downtime',
        question: 'Will migrating our existing app cause downtime?',
        answer: 'We run parallel staging environments and cut over DNS only after full smoke testing to minimize or eliminate downtime.',
      },
      {
        id: 'cloud-backup',
        question: 'Are automated database backups included?',
        answer: 'Yes. Every production setup includes scheduled backups and documented restore procedures.',
      },
    ],
  },
  {
    id: 'ai-automation',
    slug: 'ai-chatbots-workflow-automation',
    title: 'AI Chatbots & Workflow Automation',
    category: 'Cloud & AI',
    timeline: '2 – 5 Weeks',
    startingPrice: '₹34,999',
    tagline: '24/7 lead qualification, WhatsApp workflows, and smart process automation.',
    shortDescription:
      'Smart assistants, document processing, and business process automation to save hours daily.',
    fullDescription:
      'Automate repetitive lead qualification, WhatsApp customer support, invoice parsing, and CRM syncs with reliable, human-in-the-loop workflow automation.',
    overview:
      'Stop losing leads to slow response times or burning team hours on repetitive copy-paste tasks. We connect your website, official WhatsApp API, CRM, and email alerts into dependable automated pipelines.',
    features: ['Custom AI Agents', 'WhatsApp & Web Bots', 'Data Analytics', 'Lead Qualification'],
    deliverables: [
      'Workflow Mapping & Trigger Specification',
      'Official WhatsApp API & Web Widget Integration',
      'Automated Lead Qualification & Routing Logic',
      'CRM, Email & Google Sheets / DB Sync Webhooks',
      'Human-in-the-Loop Escalation & Audit Logs',
      'Admin Monitoring View & Team Onboarding',
    ],
    techStack: ['TypeScript', 'Node.js', 'WhatsApp API', 'Webhooks', 'Next.js', 'PostgreSQL', 'REST APIs'],
    useCases: [
      {
        industry: 'Finance & Advisory',
        title: '24/7 WhatsApp Inquiry Qualifier',
        description: 'Collect loan/tax requirements, answer FAQs, and route qualified leads straight to advisors.',
      },
      {
        industry: 'E-Commerce',
        title: 'Order Confirmation & Dispatch Alerts',
        description: 'Send instant WhatsApp receipts, tracking links, and delivery reminders automatically.',
      },
      {
        industry: 'Healthcare',
        title: 'Appointment Reminders & Report Delivery',
        description: 'Reduce no-shows with automated reminders and secure report notifications.',
      },
    ],
    processSteps: [
      { step: '01', title: 'Process Audit', detail: 'Identify high-ROI manual workflows and lead drop-off points.' },
      { step: '02', title: 'Flow Design', detail: 'Map message templates, fallback rules, and CRM fields.' },
      { step: '03', title: 'API & Bot Build', detail: 'Implement signed webhooks, retries, and logging.' },
      { step: '04', title: 'Live Rollout', detail: 'End-to-end testing with real handoffs to your team.' },
    ],
    faqs: [
      {
        id: 'ai-official',
        question: 'Do you use the official WhatsApp Business API?',
        answer: 'Yes. We integrate using official WhatsApp Business API patterns to protect your number and ensure reliable delivery.',
      },
      {
        id: 'ai-human',
        question: 'Can a human team member take over a conversation anytime?',
        answer: 'Yes. Every automated flow includes clear human escalation and fallback routing.',
      },
      {
        id: 'ai-crm',
        question: 'Can leads sync directly into our existing CRM or database?',
        answer: 'Yes. We connect via REST APIs and webhooks to push structured lead data wherever your team works.',
      },
    ],
  },
  {
    id: 'digital-growth',
    slug: 'digital-marketing-brand-growth',
    title: 'Digital Marketing & Brand Growth',
    category: 'Digital & Marketing',
    timeline: 'Ongoing / Monthly',
    startingPrice: '₹24,999',
    tagline: 'Technical SEO, conversion-focused landing pages, and measurable lead generation.',
    shortDescription:
      'Result-driven SEO, performance ads, social media, and conversion-focused brand strategy.',
    fullDescription:
      'Drive qualified traffic and measurable revenue with technical SEO, landing page optimization, and targeted Meta & Google Ads campaigns.',
    overview:
      'Great software deserves qualified traffic. We combine technical SEO (Core Web Vitals, structured JSON-LD data, clean architecture) with high-converting landing pages and transparent monthly reporting.',
    features: ['SEO & Content', 'Meta & Google Ads', 'UI/UX & Branding', 'Lead Generation'],
    deliverables: [
      'Technical SEO & Core Web Vitals Audit',
      'On-Page Metadata & JSON-LD Schema Setup',
      'High-Converting Campaign Landing Pages',
      'Google & Meta Ads Funnel Configuration',
      'Analytics & Conversion Event Tracking',
      'Monthly Performance & Lead ROI Report',
    ],
    techStack: ['Next.js SEO', 'Schema.org JSON-LD', 'Google Search Console', 'GA4', 'Meta Ads', 'Google Ads'],
    useCases: [
      {
        industry: 'Local & B2B Services',
        title: 'Search Visibility & Inquiry Funnels',
        description: 'Rank for high-intent service queries with fast SSR pages and clear quote CTAs.',
      },
      {
        industry: 'E-Commerce',
        title: 'Product SEO & Retargeting Flows',
        description: 'Optimize product pages and recover abandoned carts with targeted campaigns.',
      },
      {
        industry: 'Education',
        title: 'Seasonal Admission Lead Campaigns',
        description: 'Dedicated admission landing pages wired directly to WhatsApp and CRM.',
      },
    ],
    processSteps: [
      { step: '01', title: 'Baseline Audit', detail: 'Review rankings, speed scores, and funnel drop-offs.' },
      { step: '02', title: 'Foundation Fix', detail: 'Implement technical SEO, schema, and tracking events.' },
      { step: '03', title: 'Launch Campaigns', detail: 'Publish landing pages and targeted ad creatives.' },
      { step: '04', title: 'Iterate Monthly', detail: 'Optimize spend and copy based on qualified inquiries.' },
    ],
    faqs: [
      {
        id: 'mkt-seo',
        question: 'How long does technical SEO take to show measurable results?',
        answer: 'Indexing and Core Web Vitals improvements reflect within weeks, while organic ranking growth typically compounds over 3–6 months.',
      },
      {
        id: 'mkt-ads',
        question: 'Do you manage ad spend transparently?',
        answer: 'Yes. Ad accounts remain 100% owned by your business with direct billing and clear monthly reports.',
      },
      {
        id: 'mkt-landing',
        question: 'Are landing pages built inside our Next.js website?',
        answer: 'Yes. We build fast, brand-consistent pages that maintain top Lighthouse performance.',
      },
    ],
  },
  {
    id: 'ecommerce-solutions',
    slug: 'ecommerce-payment-platforms',
    title: 'E-Commerce & Payment Platforms',
    category: 'Business Solutions',
    timeline: '3 – 8 Weeks',
    startingPrice: '₹54,999',
    tagline: 'Fast online stores with Razorpay/Stripe checkout, GST billing, and order tracking.',
    shortDescription:
      'End-to-end online stores with inventory, shipping, GST billing, and payment gateway setup.',
    fullDescription:
      'Launch fast, conversion-focused D2C stores and B2B ordering portals with Razorpay/Stripe checkout, shipping automation, and GST-ready invoicing.',
    overview:
      'We build custom commerce storefronts engineered for mobile speed, clean inventory management, secure server-side payment verification, and automated WhatsApp order notifications.',
    features: ['Custom Storefronts', 'Multi-Vendor Portals', 'Payment Gateways', 'Order Tracking'],
    deliverables: [
      'Mobile-First Storefront & Product Filtering',
      'Cart, Checkout & Razorpay/Stripe Integration',
      'Admin Dashboard for Products, Stock & Orders',
      'GST-Ready Invoice PDF Generation',
      'Shipping API Sync & WhatsApp Order Alerts',
      'Technical SEO, Sitemap & Speed Optimization',
    ],
    techStack: ['Next.js & React', 'Node.js', 'PostgreSQL', 'Razorpay', 'Stripe', 'WhatsApp API', 'AWS'],
    useCases: [
      {
        industry: 'D2C Retail',
        title: 'High-Speed Mobile Commerce Store',
        description: 'Instant category filtering, UPI/card checkout, and automated tracking messages.',
      },
      {
        industry: 'Wholesale & B2B',
        title: 'Dealer Ordering & GST Portal',
        description: 'Tiered pricing, bulk order sheets, credit tracking, and downloadable tax invoices.',
      },
      {
        industry: 'Multi-Vendor',
        title: 'Marketplace Order Management',
        description: 'Vendor dashboards, commission tracking, and centralized payout summaries.',
      },
    ],
    processSteps: [
      { step: '01', title: 'Catalog & Tax Setup', detail: 'Define SKUs, variants, shipping zones, and GST rules.' },
      { step: '02', title: 'Storefront UI', detail: 'Design fast product discovery and friction-free checkout.' },
      { step: '03', title: 'Payment & Shipping', detail: 'Integrate signed webhooks, receipts, and courier APIs.' },
      { step: '04', title: 'Launch & Optimize', detail: 'End-to-end test orders, SEO checks, and analytics.' },
    ],
    faqs: [
      {
        id: 'ecom-pay',
        question: 'Which payment gateways do you integrate?',
        answer: 'We integrate Razorpay, Stripe, and other standard UPI/card gateways with server-side webhook verification.',
      },
      {
        id: 'ecom-gst',
        question: 'Does the system support GST invoicing?',
        answer: 'Yes. Orders automatically generate compliant tax invoice PDFs with HSN/tax breakdowns.',
      },
      {
        id: 'ecom-speed',
        question: 'How fast will the storefront load on mobile?',
        answer: 'Built on Next.js with AVIF/WebP image optimization and clean Tailwind CSS to target sub-1.5s Core Web Vitals.',
      },
    ],
  },
  {
    id: 'it-consulting',
    slug: 'dedicated-tech-teams-consulting',
    title: 'Dedicated Tech Teams & Consulting',
    category: 'Business Solutions',
    timeline: 'Flexible Retainer',
    startingPrice: 'Custom',
    tagline: 'On-demand senior engineers, architecture reviews, and enterprise SLA support.',
    shortDescription:
      'On-demand engineers, architecture reviews, and long-term maintenance for growing businesses.',
    fullDescription:
      'Scale your engineering capacity immediately with vetted full-stack developers, technical architects, and 24/7 SLA support.',
    overview:
      'Whether you need to modernize a legacy .NET/SQL system, ship a high-priority product roadmap, or maintain institutional portals under strict SLAs, our dedicated team plugs directly into your workflow.',
    features: ['Dedicated Developers', 'System Architecture', 'Legacy Modernization', '24/7 SLA Support'],
    deliverables: [
      'Dedicated Full-Stack / Cloud Engineering Bandwidth',
      'Architecture & Security Codebase Reviews',
      'Legacy Modernization & Migration Roadmaps',
      'Weekly Sprint Planning, Demos & Velocity Tracking',
      'Priority Bug Fixes, Patches & Monitoring',
      'Comprehensive Technical Documentation Handover',
    ],
    techStack: ['Next.js & React', 'Angular', '.NET Web API', 'Node.js', 'MS SQL Server', 'PostgreSQL', 'AWS'],
    useCases: [
      {
        industry: 'Government & Institutional',
        title: 'GeM & Procurement-Ready Engineering',
        description: 'Structured documentation, SLA tracking, and compliant milestone reporting.',
      },
      {
        industry: 'Enterprise IT',
        title: 'Legacy .NET / SQL Modernization',
        description: 'Incrementally migrate older portals to modern responsive frontends and APIs.',
      },
      {
        industry: 'Funded Startups',
        title: 'Extended Product Engineering Squad',
        description: 'Ship features faster without the overhead of multi-month recruiting cycles.',
      },
    ],
    processSteps: [
      { step: '01', title: 'Technical Alignment', detail: 'Assess repo health, roadmap priorities, and skill needs.' },
      { step: '02', title: 'Team Onboarding', detail: 'Set up Git access, CI checks, and sprint cadence.' },
      { step: '03', title: 'Continuous Delivery', detail: 'Weekly demos, PR reviews, and predictable releases.' },
      { step: '04', title: 'Scale Flexibly', detail: 'Adjust capacity up or down as your roadmap evolves.' },
    ],
    faqs: [
      {
        id: 'cons-comms',
        question: 'How do we communicate with the dedicated engineering team?',
        answer: 'Directly via WhatsApp, Slack/Teams, email, and weekly video sprint demos—no layers of account managers.',
      },
      {
        id: 'cons-nda',
        question: 'Do you sign NDAs and IP protection agreements?',
        answer: 'Yes. Standard NDAs, confidentiality clauses, and 100% IP assignment are part of every enterprise engagement.',
      },
      {
        id: 'cons-gem',
        question: 'Are you ready for institutional and enterprise procurement?',
        answer: 'Yes. We provide formal SOWs, GST invoicing, and structured documentation aligned with enterprise standards.',
      },
    ],
  },
];
