import { Router, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  companyProfile,
  portfolioProjects,
  pricingTiers,
  services,
  testimonials,
} from '../data/companyData.js';

const router = Router();

interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  phone?: string;
  service: string;
  budget?: string;
  message: string;
  createdAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');

function loadStoredData(): {
  contacts: ContactSubmission[];
  newsletter: string[];
} {
  try {
    if (fs.existsSync(SUBMISSIONS_FILE)) {
      const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
      };
    }
  } catch (err) {
    console.warn('Could not read submissions file:', err);
  }
  return { contacts: [], newsletter: [] };
}

function saveStoredData(contacts: ContactSubmission[], newsletter: Set<string>) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      SUBMISSIONS_FILE,
      JSON.stringify(
        { contacts, newsletter: Array.from(newsletter) },
        null,
        2
      ),
      'utf-8'
    );
  } catch (err) {
    console.warn('Could not persist submissions file:', err);
  }
}

const initialData = loadStoredData();
const contactSubmissions: ContactSubmission[] = initialData.contacts;
const newsletterSubscribers = new Set<string>(initialData.newsletter);

async function sendLeadAlerts(submission: ContactSubmission) {
  const resendKey = process.env.RESEND_API_KEY;
  const alertTo = process.env.ALERT_EMAIL_TO || companyProfile.email;
  const alertFrom =
    process.env.ALERT_EMAIL_FROM || 'Drpits.com <onboarding@resend.dev>';
  const webhookUrl = process.env.LEAD_WEBHOOK_URL;

  const tasks: Promise<void>[] = [];

  if (resendKey) {
    tasks.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: alertFrom,
          to: [alertTo],
          subject: `New Drpits.com Lead: ${submission.name} (${submission.service})`,
          html: `
            <h2>New Inquiry on Drpits.com</h2>
            <p><strong>Ref:</strong> ${submission.id}</p>
            <p><strong>Name:</strong> ${submission.name}</p>
            <p><strong>Email:</strong> ${submission.email}</p>
            <p><strong>Phone:</strong> ${submission.phone || 'N/A'}</p>
            <p><strong>Service:</strong> ${submission.service}</p>
            <p><strong>Budget:</strong> ${submission.budget || 'Not specified'}</p>
            <p><strong>Message:</strong><br/>${submission.message}</p>
          `,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            console.warn('Resend email alert failed:', await res.text());
          }
        })
        .catch((err) => console.warn('Resend email alert error:', err))
    );
  }

  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `New Drpits.com Lead (${submission.id})\nName: ${submission.name}\nEmail: ${submission.email}\nPhone: ${submission.phone || 'N/A'}\nService: ${submission.service}\nBudget: ${submission.budget || 'N/A'}\nMessage: ${submission.message}`,
          submission,
        }),
      })
        .then((res) => {
          if (!res.ok) {
            console.warn('Lead webhook failed with status:', res.status);
          }
        })
        .catch((err) => console.warn('Lead webhook error:', err))
    );
  }

  await Promise.allSettled(tasks);
}

router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Drpits.com API',
    timestamp: new Date().toISOString(),
  });
});

router.get('/company', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: companyProfile,
  });
});

router.get('/services', (req: Request, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const filtered = category
    ? services.filter((s) => s.category.toLowerCase() === category.toLowerCase())
    : services;

  res.json({
    success: true,
    count: filtered.length,
    data: filtered,
  });
});

router.get('/portfolio', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: portfolioProjects.length,
    data: portfolioProjects,
  });
});

router.get('/testimonials', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: testimonials.length,
    data: testimonials,
  });
});

router.get('/pricing', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: pricingTiers.length,
    data: pricingTiers,
  });
});

router.post('/contact', async (req: Request, res: Response) => {
  const { name, email, phone, service, budget, message } = req.body ?? {};

  if (!name || !email || !message) {
    res.status(400).json({
      success: false,
      error: 'Name, email, and message are required.',
    });
    return;
  }

  const submission: ContactSubmission = {
    id: `INQ-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).trim(),
    phone: phone ? String(phone).trim() : undefined,
    service: service ? String(service).trim() : 'General Inquiry',
    budget: budget ? String(budget).trim() : undefined,
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
  };

  contactSubmissions.push(submission);
  saveStoredData(contactSubmissions, newsletterSubscribers);

  // Fire-and-forget external email/webhook alerts if configured
  void sendLeadAlerts(submission);

  res.status(201).json({
    success: true,
    message: 'Thank you! Your inquiry has been received by Drpits.com.',
    data: {
      id: submission.id,
      createdAt: submission.createdAt,
    },
  });
});

router.post('/newsletter', (req: Request, res: Response) => {
  const { email } = req.body ?? {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({
      success: false,
      error: 'Please provide a valid email address.',
    });
    return;
  }

  newsletterSubscribers.add(email.trim().toLowerCase());
  saveStoredData(contactSubmissions, newsletterSubscribers);

  res.status(201).json({
    success: true,
    message: 'Subscribed to Drpits.com updates.',
  });
});

export default router;
