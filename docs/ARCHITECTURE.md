# Architecture

ROSAYA is structured as a full-stack Next.js application using the App Router, React Server Components, TypeScript, Prisma, and PostgreSQL.

## Layers

- `src/app`: pages, layouts, route handlers, SEO routes
- `src/components`: UI, layout, product, dashboard, and reusable experience components
- `src/lib`: database, auth, security, formatting, SEO, utilities
- `src/services`: domain services for search, inventory, payments, AI, analytics, notifications
- `prisma`: relational data model and seed script
- `docs`: API, deployment, and production operations

## Security

- Password hashing with bcrypt
- JWT httpOnly cookies
- Role-based access control
- Zod validation
- Prisma ORM for SQL injection resistance
- Secure headers
- Rate limiting utility
- Payment webhook separation

## Scaling Path

For high traffic, add Redis for cart/session/rate-limit state, a queue for receipt/notification delivery, object storage for uploads, and a search engine such as Meilisearch, Typesense, Algolia, or OpenSearch.
