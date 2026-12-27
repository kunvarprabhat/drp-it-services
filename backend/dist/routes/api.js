"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const companyData_js_1 = require("../data/companyData.js");
const router = (0, express_1.Router)();
const DATA_DIR = node_path_1.default.resolve(process.cwd(), 'data');
const SUBMISSIONS_FILE = node_path_1.default.join(DATA_DIR, 'submissions.json');
function loadStoredData() {
    try {
        if (node_fs_1.default.existsSync(SUBMISSIONS_FILE)) {
            const raw = node_fs_1.default.readFileSync(SUBMISSIONS_FILE, 'utf-8');
            const parsed = JSON.parse(raw);
            return {
                contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
                newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
            };
        }
    }
    catch (err) {
        console.warn('Could not read submissions file:', err);
    }
    return { contacts: [], newsletter: [] };
}
function saveStoredData(contacts, newsletter) {
    try {
        if (!node_fs_1.default.existsSync(DATA_DIR)) {
            node_fs_1.default.mkdirSync(DATA_DIR, { recursive: true });
        }
        node_fs_1.default.writeFileSync(SUBMISSIONS_FILE, JSON.stringify({ contacts, newsletter: Array.from(newsletter) }, null, 2), 'utf-8');
    }
    catch (err) {
        console.warn('Could not persist submissions file:', err);
    }
}
const initialData = loadStoredData();
const contactSubmissions = initialData.contacts;
const newsletterSubscribers = new Set(initialData.newsletter);
async function sendLeadAlerts(submission) {
    const resendKey = process.env.RESEND_API_KEY;
    const alertTo = process.env.ALERT_EMAIL_TO || companyData_js_1.companyProfile.email;
    const alertFrom = process.env.ALERT_EMAIL_FROM || 'Drpits.com <onboarding@resend.dev>';
    const webhookUrl = process.env.LEAD_WEBHOOK_URL;
    const tasks = [];
    if (resendKey) {
        tasks.push(fetch('https://api.resend.com/emails', {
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
            .catch((err) => console.warn('Resend email alert error:', err)));
    }
    if (webhookUrl) {
        tasks.push(fetch(webhookUrl, {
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
            .catch((err) => console.warn('Lead webhook error:', err)));
    }
    await Promise.allSettled(tasks);
}
router.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'Drpits.com API',
        timestamp: new Date().toISOString(),
    });
});
router.get('/company', (_req, res) => {
    res.json({
        success: true,
        data: companyData_js_1.companyProfile,
    });
});
router.get('/services', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const filtered = category
        ? companyData_js_1.services.filter((s) => s.category.toLowerCase() === category.toLowerCase())
        : companyData_js_1.services;
    res.json({
        success: true,
        count: filtered.length,
        data: filtered,
    });
});
router.get('/portfolio', (_req, res) => {
    res.json({
        success: true,
        count: companyData_js_1.portfolioProjects.length,
        data: companyData_js_1.portfolioProjects,
    });
});
router.get('/testimonials', (_req, res) => {
    res.json({
        success: true,
        count: companyData_js_1.testimonials.length,
        data: companyData_js_1.testimonials,
    });
});
router.get('/pricing', (_req, res) => {
    res.json({
        success: true,
        count: companyData_js_1.pricingTiers.length,
        data: companyData_js_1.pricingTiers,
    });
});
router.post('/contact', async (req, res) => {
    const { name, email, phone, service, budget, message } = req.body ?? {};
    if (!name || !email || !message) {
        res.status(400).json({
            success: false,
            error: 'Name, email, and message are required.',
        });
        return;
    }
    const submission = {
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
router.post('/newsletter', (req, res) => {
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
exports.default = router;
