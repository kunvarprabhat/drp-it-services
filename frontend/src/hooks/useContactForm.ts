'use client';

import { useState, FormEvent } from 'react';
import { submitInquiry } from '@/services/contactService';
import { isValidEmail, isValidPhone } from '@/utils/formatters';

export function useContactForm(defaultService = 'Web & Mobile App Development') {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [service, setService] = useState(defaultService);
  const [budget, setBudget] = useState('₹25,000 – ₹75,000');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState(''); // spam guard
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ message: string; id?: string } | null>(null);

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
