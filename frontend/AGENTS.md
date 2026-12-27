<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:drp-naming-rules -->

## DRP IT Services — Strict Website Naming & File Creation Rules

Before creating or renaming any file, folder, component, route, or symbol in `frontend/`, you MUST follow these rules strictly:

1. **Brand Naming:**
   - Always use **DRP IT Services** for user-facing brand titles, headings, and copyright notices.
   - Use `drpits.com` only for domain references, URLs, and email addresses (`contact@drpits.com`).
2. **Folder Naming (`kebab-case` only):**
   - Feature folders under `src/features/`: `home/`, `about-us/`, `services/`, `portfolio/`, `industries/`, `careers/`, `blog/`, `contact-us/`, `legal/`.
   - Never create empty folders, duplicate folders, temporary files, or ERP folders inside the website app.
3. **Component & Page Naming (`PascalCase.tsx`):**
   - Layout & shared website components (`src/components/`, `src/layouts/`): `WebsiteLayout.tsx`, `WebsiteHeader.tsx`, `WebsiteNavbar.tsx`, `WebsiteFooter.tsx`, `CallToAction.tsx`, `NewsletterForm.tsx`, `DrpLogo.tsx`, `Icons.tsx`.
   - Feature pages (`src/features/<feature>/pages/`): must end with `Page.tsx` (e.g., `HomePage.tsx`, `AboutUsPage.tsx`, `ServicesPage.tsx`, `ServiceDetailsPage.tsx`, `PortfolioPage.tsx`, `ProjectDetailsPage.tsx`, `IndustriesPage.tsx`, `CareersPage.tsx`, `BlogPage.tsx`, `BlogDetailsPage.tsx`, `ContactUsPage.tsx`, `PrivacyPolicyPage.tsx`, `TermsAndConditionsPage.tsx`, `NotFoundPage.tsx`).
   - Feature components (`src/features/<feature>/components/`): descriptive `PascalCase.tsx` matching the exported component (e.g., `HeroSection.tsx`, `ServicesOverview.tsx`, `ServiceCard.tsx`, `PortfolioGrid.tsx`, `PricingSection.tsx`, `TestimonialSection.tsx`, `ContactForm.tsx`).
4. **Services, Data, Types, Routes & Styles:**
   - Services (`src/services/`): `camelCaseService.ts` (e.g., `websiteService.ts`).
   - Static/fallback data (`src/data/`): `camelCaseData.ts` (e.g., `websiteData.ts`).
   - Routes (`src/routes/`): `routes.ts` exporting `UPPER_SNAKE_CASE` route map (`WEBSITE_ROUTES`).
   - Types/Interfaces (`src/types/`): `camelCase.ts` file with `PascalCase` interfaces (`ServiceItem`, `PortfolioItem`, `CompanyProfile`).
   - Hooks: `useFeatureName.ts`; Utilities: `camelCase.ts`; Constants: `UPPER_SNAKE_CASE`; CSS (`src/styles/`): `kebab-case.css` (`globals.css`).
5. **Pre-Creation Checklist:**
   - Check `src/components/` and `src/features/` first to avoid duplicates.
   - Match the filename 1-to-1 with the primary exported symbol.
   - Never use random, abbreviated, or inconsistent names (e.g., no `comp1.tsx`, `temp.tsx`, `test2.ts`, or `Drpits*` in UI component names).
6. **Strict Logo-Derived Color Rule:**
   - Only use colors derived from the official **DRP IT Services** logo (`#e8533d`, `#3b8fd4`/`#2b7bba`, `#263238`/`#1e293b`, `#ffffff`, `#f8fafc`, `#e2e8f0`).
   - Strictly avoid purple, violet, neon blue, neon pink, electric cyan, glowing/rainbow gradients, and glassmorphism.

<!-- END:drp-naming-rules -->
