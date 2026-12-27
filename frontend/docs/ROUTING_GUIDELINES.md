# Routing Guidelines

All public routes are centralized in `src/routes/routes.ts` (`WEBSITE_ROUTES`) and mapped to thin Next.js App Router wrappers in `src/app/`:

- `/` → `HomePage`
- `/about-us` → `AboutUsPage`
- `/services` & `/services/[slug]` → `ServicesPage` & `ServiceDetailsPage`
- `/portfolio` & `/portfolio/[slug]` → `PortfolioPage` & `ProjectDetailsPage`
- `/industries` → `IndustriesPage`
- `/careers` → `CareersPage`
- `/blog` & `/blog/[slug]` → `BlogPage` & `BlogDetailsPage`
- `/contact-us` → `ContactUsPage`
- `/privacy-policy` & `/terms-and-conditions` → Legal pages
- `not-found.tsx` → `NotFoundPage`
