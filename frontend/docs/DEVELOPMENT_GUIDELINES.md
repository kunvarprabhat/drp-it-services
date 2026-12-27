# Development Guidelines

## Commands

```bash
npm run dev        # Start local dev server on http://localhost:3000
npm run start:dev  # Alias for dev server
npm run lint       # Run ESLint across src/
npm run build      # TypeScript check + Next.js production build
```

## Rules
- Never commit secrets or `.env.local`.
- Never mix ERP modules into the public website.
- Run `npm run lint` and `npm run build` before finalizing any change.
