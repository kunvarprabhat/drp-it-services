# Website Architecture

- `src/app/` — Thin Next.js App Router route wrappers + SEO (`sitemap.ts`, `robots.ts`, `icon.svg`, `manifest.ts`).
- `src/features/` — Feature-based modules (`home`, `about-us`, `services`, `portfolio`, `industries`, `careers`, `blog`, `contact-us`, `legal`).
- `src/components/` — Reusable layout (`WebsiteHeader`, `WebsiteFooter`, `WebsiteLogo`), navigation (`DesktopNavigation`, `MobileNavigation`, `MobileMenu`), and shared website components (`CallToAction`, `NewsletterForm`, `Icons`).
- `src/hooks/` & `src/services/` — Form validation hooks (`useContactForm.ts`) and API services (`websiteService.ts`, `contactService.ts`).
- `src/styles/` — Design tokens (`tokens.css`) and Tailwind entry (`globals.css`).
