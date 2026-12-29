import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import JsonLd from '@/components/JsonLd';
import { ScrollProgress } from '@/components/motion/MotionPrimitives';
import SplashScreen from '@/components/ui/SplashScreen';
import { SITE_CONFIG } from '@/lib/site-config';
import '@/styles/globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  preload: false,
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  preload: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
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
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-900">
        <SplashScreen />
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
            url: SITE_CONFIG.siteUrl,
          }}
        />
        {children}
      </body>
    </html>
  );
}
