import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import JsonLd from '@/components/JsonLd';
import { ScrollProgress } from '@/components/motion/MotionPrimitives';
import { SITE_CONFIG } from '@/lib/site-config';
import '@/styles/globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://drpits.com'),
  title: {
    default: 'DRP IT Services (drpits.com) — Technology, Cloud & Business Solutions',
    template: '%s | DRP IT Services',
  },
  description:
    'Web & Mobile Apps, Custom Software, Cloud & DevOps, Workflow Automation, and Digital Growth by DRP IT Services.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'DRP IT Services',
    title: 'DRP IT Services — Technology, Cloud & Digital Solutions',
    description:
      'Custom software, web & mobile apps, cloud infrastructure, and digital solutions by DRP IT Services.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DRP IT Services — Technology, Cloud & Digital Solutions',
    description:
      'Custom software, web & mobile apps, cloud infrastructure, and digital solutions by DRP IT Services.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-900">
        <ScrollProgress />
        <JsonLd
          schema={{
            type: 'Organization',
            name: SITE_CONFIG.name,
            url: SITE_CONFIG.siteUrl,
            email: SITE_CONFIG.email,
            telephone: SITE_CONFIG.phone,
            description:
              'Custom web & mobile apps, cloud infrastructure, workflow automation, and digital solutions.',
            sameAs: [
              SITE_CONFIG.social.linkedin,
              SITE_CONFIG.social.instagram,
              SITE_CONFIG.social.facebook,
              SITE_CONFIG.social.youtube,
            ],
          }}
        />
        <JsonLd
          schema={{
            type: 'WebSite',
            name: 'DRP IT Services',
            url: 'https://drpits.com',
          }}
        />
        {children}
      </body>
    </html>
  );
}
