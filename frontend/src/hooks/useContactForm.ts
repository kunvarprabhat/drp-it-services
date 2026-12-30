'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { submitInquiry } from '@/services/contactService';
import { isValidEmail, isValidPhone } from '@/utils/formatters';

export interface PrefillContactDetail {
  service?: string;
  budget?: string;
  message?: string;
}

export function useContactForm(defaultService = 'Web & Mobile App Development') {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [service, setService] = useState(defaultService);
  const [budget, setBudget] = useState('₹25k – ₹50k');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ message: string; id?: string } | null>(null);

  useEffect(() => {
    function applyPrefill(detail: PrefillContactDetail | null) {
      if (!detail) return;
      if (detail.service) setService(detail.service);
      if (detail.budget) setBudget(detail.budget);
      if (detail.message) setMessage(detail.message);
      setSuccess(null);
      setError(null);
    }

    try {
      const saved = sessionStorage.getItem('drp_prefill_contact');
      if (saved) {
        sessionStorage.removeItem('drp_prefill_contact');
        applyPrefill(JSON.parse(saved) as PrefillContactDetail);
      }
    } catch {
      // Ignore storage access errors
    }

    function onPrefill(e: Event) {
      const custom = e as CustomEvent<PrefillContactDetail>;
      applyPrefill(custom.detail);
    }

    window.addEventListener('drp:prefill-contact', onPrefill);
    return () => window.removeEventListener('drp:prefill-contact', onPrefill);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (honeypot.trim().length > 0) {
      setError('Spam check failed.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid phone number (7–15 digits).');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please provide at least 10 characters in project details.');
      return;
    }

    setLoading(true);
    try {
      const res = await submitInquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        company: company.trim() || undefined,
        service,
        budget,
        message: message.trim(),
      });
      setSuccess({ message: res.message, id: res.id });
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach backend API. Please try again or contact us via email/WhatsApp.'
      );
    } finally {
      setLoading(false);
    }
  }

  return {
    fields: { name, email, phone, company, service, budget, message, honeypot },
    setters: {
      setName,
      setEmail,
      setPhone,
      setCompany,
      setService,
      setBudget,
      setMessage,
      setHoneypot,
    },
    loading,
    error,
    success,
    handleSubmit,
    resetSuccess: () => setSuccess(null),
  };
}
