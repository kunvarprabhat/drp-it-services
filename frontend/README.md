# DRP IT Services — Public Website

Clean, modular Next.js App Router website for **DRP IT Services** (`drpits.com`).

## Folder Structure

- `src/app/` — Next.js App Router routes (`/`, `/about-us`, `/services`, `/portfolio`, `/industries`, `/careers`, `/blog`, `/contact-us`, `/privacy-policy`, `/terms-and-conditions`)
- `src/features/` — Feature-based pages & components (`home`, `about-us`, `services`, `portfolio`, `industries`, `careers`, `blog`, `contact-us`, `legal`)
- `src/components/` — Shared website components (`WebsiteHeader`, `WebsiteNavbar`, `WebsiteFooter`, `CallToAction`, `NewsletterForm`, `DrpLogo`, `Icons`)
- `src/layouts/` — `WebsiteLayout.tsx`
- `src/routes/` — Centralized `WEBSITE_ROUTES`
- `src/services/` — API client (`websiteService.ts`)
- `src/data/` — Static & fallback website data (`websiteData.ts`)
- `src/types/` — TypeScript interfaces (`website.ts`)
- `src/styles/` — `globals.css`

## Commands

```bash
npm run dev     # Start website on http://localhost:3000
npm run build   # Production build
npm run lint    # ESLint check
```
