import type { Metadata } from 'next';
import TermsAndConditionsPage from '@/features/legal/pages/TermsAndConditionsPage';

export const metadata: Metadata = {
  title: 'Terms & Conditions, Refund & Shipping Policy | DRP IT Services',
  description:
    'Terms and Conditions, Refund and Cancellation Policy, and Shipping and Delivery Policy for DRP IT Services (www.drpits.com).',
};

export default function Page() {
  return <TermsAndConditionsPage />;
}
