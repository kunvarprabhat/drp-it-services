export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  category: 'IT & Software' | 'Digital & Marketing' | 'Cloud & AI' | 'Business Solutions';
  shortDescription: string;
  fullDescription: string;
  timeline: string;
  features: string[];
  deliverables: string[];
}

export interface ArchitectureNode {
  stage: 'Client' | 'API' | 'Database' | 'Integrations';
  label: string;
}

export interface PortfolioItem {
  id: string;
  slug: string;
  title: string;
  client: string;
  category: string;
  filterCategory:
    | 'Enterprise ERP & Portals'
    | 'Healthcare & Labs'
    | 'E-Commerce & Payments'
    | 'AI & WhatsApp Automation';
  formService: string;
  summary: string;
  challenge: string;
  solution: string;
  impact: string;
  impactMetric?: string;
  liveUrl?: string;
  logo?: string;
  stack: string[];
  architecture: ArchitectureNode[];
  securityHighlights: string[];
}

export interface IndustryItem {
  id: string;
  name: string;
  badge?: string;
  timeline?: string;
  summary: string;
  solutions: string[];
}

export interface CareerOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  experience: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  author: string;
  excerpt: string;
  content: string[];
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

export interface CompanyProfile {
  name: string;
  tagline: string;
  email: string;
  emails: {
    ceo?: string;
    info: string;
    contact: string;
  };
  phone: string;
  whatsapp: string;
  location: string;
  hours: string;
  stats: { label: string; value: string }[];
}
