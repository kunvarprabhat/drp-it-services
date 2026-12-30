'use client';

import { SendIcon, WhatsAppIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';
import { useContactForm } from '@/hooks/useContactForm';
import InquirySuccessMessage from '@/features/contact-us/components/InquirySuccessMessage';

export default function ContactForm() {
  const { fields, setters, loading, error, success, handleSubmit, resetSuccess } =
    useContactForm();

  const whatsappUrl = `https://wa.me/${COMPANY_INFO.whatsapp}?text=${encodeURIComponent(
    `Hi DRP IT Services! I am interested in ${fields.service}.${fields.name ? ` Name: ${fields.name}.` : ''}${fields.company ? ` Company: ${fields.company}.` : ''}${fields.message ? ` Details: ${fields.message}` : ''}`
  )}`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8"
    >
      <h3 className="text-xl font-bold text-slate-900">
        Start Your Project with DRP IT Services
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Tell us what you want to build and our team will get back within 24 hours.
      </p>

      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-hp">Leave this field empty</label>
        <input
          id="website-hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={fields.honeypot}
          onChange={(e) => setters.setHoneypot(e.target.value)}
        />
      </div>

      {success ? (
        <div className="mt-6">
          <InquirySuccessMessage
            message={success.message}
            referenceId={success.id}
            onReset={resetSuccess}
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                Full Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={fields.name}
                onChange={(e) => setters.setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email Address *
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={fields.email}
                onChange={(e) => setters.setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-phone" className="mb-1.5 block text-sm font-medium text-slate-700">
                Phone / WhatsApp
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={fields.phone}
                onChange={(e) => setters.setPhone(e.target.value)}
                placeholder="+91 88699 25907"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              />
            </div>
            <div>
              <label htmlFor="contact-company" className="mb-1.5 block text-sm font-medium text-slate-700">
                Company Name
              </label>
              <input
                id="contact-company"
                type="text"
                value={fields.company}
                onChange={(e) => setters.setCompany(e.target.value)}
                placeholder="Your company (optional)"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-service" className="mb-1.5 block text-sm font-medium text-slate-700">
                Service Interested In
              </label>
              <select
                id="contact-service"
                value={fields.service}
                onChange={(e) => setters.setService(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              >
                <option>Web & Mobile App Development</option>
                <option>Cloud, DevOps & Cybersecurity</option>
                <option>AI Chatbots & Workflow Automation</option>
                <option>Digital Marketing & Brand Growth</option>
                <option>E-Commerce & Payment Platforms</option>
                <option>Dedicated Tech Teams & Consulting</option>
              </select>
            </div>
            <div>
              <label htmlFor="contact-budget" className="mb-1.5 block text-sm font-medium text-slate-700">
                Project Budget (Optional)
              </label>
              <select
                id="contact-budget"
                value={fields.budget}
                onChange={(e) => setters.setBudget(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              >
                <option>₹25k – ₹50k</option>
                <option>₹50k – ₹1.5L</option>
                <option>₹1.5L – ₹3L</option>
                <option>₹3L+ / Enterprise</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-slate-700">
              Project Details *
            </label>
            <textarea
              id="contact-message"
              required
              rows={4}
              value={fields.message}
              onChange={(e) => setters.setMessage(e.target.value)}
              placeholder="Tell us about your requirements, timeline, or goals..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#e8533d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#d6432e] disabled:opacity-60 sm:w-auto sm:flex-1"
            >
              <SendIcon className="h-4 w-4" />
              {loading ? 'Sending Inquiry...' : 'Send Inquiry'}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:w-auto"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp Us
            </a>
          </div>
        </>
      )}
    </form>
  );
}
