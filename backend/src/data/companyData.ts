export interface ServiceItem {
  id: string;
  title: string;
  category: 'IT & Software' | 'Digital & Marketing' | 'Cloud & AI' | 'Business Solutions';
  shortDescription: string;
  features: string[];
}

export interface PortfolioItem {
  id: string;
  title: string;
  client: string;
  category: string;
  summary: string;
  impact: string;
  stack: string[];
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  company: string;
  quote: string;
  rating: number;
}

export interface PricingTier {
  id: string;
  name: string;
  tagline: string;
  price: string;
  period: string;
  popular?: boolean;
  features: string[];
  cta: string;
}

export const companyProfile = {
  name: 'Drpits.com',
  tagline: 'All-in-One Technology, Digital & Business Solutions',
  email: 'contact@drpits.com',
  phone: '+91 98765 43210',
  whatsapp: '919876543210',
  location: 'India — Serving Clients Worldwide',
  hours: 'Mon – Sat, 9:30 AM – 7:30 PM IST (24/7 Enterprise SLA)',
  stats: [
    { label: 'Projects Delivered', value: '150+' },
    { label: 'Happy Clients', value: '80+' },
    { label: 'Uptime & Support', value: '24/7' },
    { label: 'Service Verticals', value: 'All-in-One' },
  ],
};

export const services: ServiceItem[] = [
  {
    id: 'web-app-dev',
    title: 'Web & Mobile App Development',
    category: 'IT & Software',
    shortDescription:
      'Custom Next.js, React, Angular, and mobile applications built for speed, security, and scale.',
    features: ['Full-Stack Web Apps', 'Android & iOS Apps', 'Custom ERP / CRM', 'API Integrations'],
  },
  {
    id: 'cloud-devops',
    title: 'Cloud, DevOps & Cybersecurity',
    category: 'Cloud & AI',
    shortDescription:
      'Reliable cloud infrastructure, CI/CD automation, and security hardening for modern teams.',
    features: ['AWS / Azure / GCP', 'Docker & Kubernetes', 'Automated Backups', 'Security Audits'],
  },
  {
    id: 'ai-automation',
    title: 'AI Chatbots & Workflow Automation',
    category: 'Cloud & AI',
    shortDescription:
      'Smart AI assistants, document processing, and business process automation to save hours daily.',
    features: ['Custom AI Agents', 'WhatsApp & Web Bots', 'Data Analytics', 'Lead Qualification'],
  },
  {
    id: 'digital-growth',
    title: 'Digital Marketing & Brand Growth',
    category: 'Digital & Marketing',
    shortDescription:
      'Result-driven SEO, performance ads, social media, and conversion-focused brand strategy.',
    features: ['SEO & Content', 'Meta & Google Ads', 'UI/UX & Branding', 'Lead Generation'],
  },
  {
    id: 'ecommerce-solutions',
    title: 'E-Commerce & Payment Platforms',
    category: 'Business Solutions',
    shortDescription:
      'End-to-end online stores with inventory, shipping, GST billing, and payment gateway setup.',
    features: ['Custom Storefronts', 'Multi-Vendor Portals', 'Payment Gateways', 'Order Tracking'],
  },
  {
    id: 'it-consulting',
    title: 'Dedicated Tech Teams & Consulting',
    category: 'Business Solutions',
    shortDescription:
      'On-demand engineers, architecture reviews, and long-term maintenance for growing businesses.',
    features: ['Dedicated Developers', 'System Architecture', 'Legacy Modernization', '24/7 SLA Support'],
  },
];

export const portfolioProjects: PortfolioItem[] = [
  {
    id: 'medflow-erp',
    title: 'Unified Healthcare & Clinic ERP',
    client: 'MedFlow Diagnostics',
    category: 'Custom ERP & Cloud',
    summary:
      'Built an end-to-end patient booking, lab reporting, GST billing, and staff attendance portal handling 12+ branches.',
    impact: '65% faster billing & zero manual sheet errors',
    stack: ['Next.js', 'Node.js', 'PostgreSQL', 'AWS'],
  },
  {
    id: 'vastra-commerce',
    title: 'Omnichannel D2C Fashion Storefront',
    client: 'Vastra Collective',
    category: 'E-Commerce & Growth',
    summary:
      'High-conversion storefront with Razorpay checkout, Shiprocket sync, WhatsApp order alerts, and SEO architecture.',
    impact: '3.2x online revenue growth in 4 months',
    stack: ['React', 'Tailwind CSS', 'Express', 'Razorpay'],
  },
  {
    id: 'finassist-ai',
    title: 'AI WhatsApp Lead & Support Agent',
    client: 'FinServe Advisory',
    category: 'AI & Automation',
    summary:
      'Automated multilingual WhatsApp assistant that qualifies loan/tax inquiries and syncs directly with the CRM.',
    impact: '24/7 instant response & 40 hrs/week saved',
    stack: ['TypeScript', 'LLM Agents', 'WhatsApp API', 'Webhooks'],
  },
];

export const testimonials: TestimonialItem[] = [
  {
    id: 't1',
    name: 'Rajesh Sharma',
    role: 'Founder & Director',
    company: 'MedFlow Diagnostics',
    quote:
      'Drpits.com replaced three separate vendors for us. Their team built our entire ERP and cloud setup on time with rock-solid support.',
    rating: 5,
  },
  {
    id: 't2',
    name: 'Ananya Verma',
    role: 'Co-Founder',
    company: 'Vastra Collective',
    quote:
      'From store design to payment gateway and performance ads, Drpits.com handled everything seamlessly. Our conversion rate doubled.',
    rating: 5,
  },
  {
    id: 't3',
    name: 'Vikram Patel',
    role: 'Operations Head',
    company: 'FinServe Advisory',
    quote:
      'Their AI WhatsApp automation completely transformed how we capture and qualify leads. Super responsive and transparent team.',
    rating: 5,
  },
];

export const pricingTiers: PricingTier[] = [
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
      'Admin Dashboard / Basic ERP & Database',
      'Payment Gateway & Email/WhatsApp Alerts',
      'Cloud Deployment + Automated Backups',
      '90 Days Priority Support & Analytics',
    ],
    cta: 'Start Growth Plan',
  },
  {
    id: 'enterprise',
    name: 'Enterprise & AI',
    tagline: 'Dedicated team, custom ERP, cloud & AI automation',
    price: 'Custom',
    period: 'retainer / project',
    features: [
      'Full Custom ERP / CRM / Multi-Vendor Platform',
      'AI Chatbots & Workflow Automation',
      'AWS / Azure DevOps & Security Hardening',
      'Dedicated Engineers & Weekly Sprints',
      '24/7 SLA Support & Monitoring',
    ],
    cta: 'Book Consultation',
  },
];
