# ROSAYA Smart Home Collections

World-class ecommerce platform scaffold for premium smart home products. Built with Next.js, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL, secure authentication, admin operations, payment provider architecture, AI features, SEO, and deployment tooling.

## Stack

- Next.js App Router
- React + TypeScript
- Tailwind CSS + shadcn-style primitives
- Framer Motion-ready component architecture
- Prisma ORM
- PostgreSQL
- JWT/httpOnly cookie auth
- Google OAuth-ready NextAuth schema
- Stripe, PayPal, and M-Pesa service adapters
- Kopo Kopo service adapter for STK Push, payment links, tills, paybill instructions, webhooks, and send-money transfers
- Cloudinary/S3-ready media configuration
- Vitest testing
- Docker and GitHub Actions CI

## Run Locally

```bash
npm install
cp .env.example .env.local
npx prisma migrate dev
npm run seed
npm run dev
```

Open:

```text
http://localhost:3000
```

## Important Environment Variables

Set the values in `.env.local`:

- `DATABASE_URL`
- `DIRECT_URL`
- `NEXTAUTH_SECRET`
- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `STRIPE_SECRET_KEY`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `MPESA_CONSUMER_KEY`
- `MPESA_CONSUMER_SECRET`
- `MPESA_BUSINESS_SHORT_CODE`
- `MPESA_PASS_KEY`
- `MPESA_CALLBACK_URL`
- `KOPOKOPO_CLIENT_ID`
- `KOPOKOPO_CLIENT_SECRET`
- `KOPOKOPO_TILL_NUMBER`
- `KOPOKOPO_PAYBILL_NUMBER`
- `KOPOKOPO_CALLBACK_URL`
- `KOPOKOPO_SEND_MONEY_CALLBACK_URL`
- `CLOUDINARY_*`
- `OPENAI_API_KEY`
- Email/SMS provider keys

## Core Features

- Premium responsive storefront
- Product browsing, search, filters, detail pages, and category pages
- Product variants, images, reviews, ratings, discounts, tags, and inventory
- Cart and checkout architecture
- User auth, dashboards, order history, wishlist, notifications
- Admin analytics, product management, orders, users, inventory, coupons, delivery tracking
- Stripe, PayPal, M-Pesa, and Kopo Kopo integration foundations
- M-Pesa Daraja STK Push and webhook route
- Kopo Kopo STK Push, payment link, till/paybill, webhook, and send-money routes
- Stripe webhook route
- AI recommendations, support assistant, product description and analytics insight services
- Sitemap, robots, Open Graph metadata, canonical URLs
- Docker, CI, testing, and deployment docs

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [API](docs/API.md)
- [Deployment](docs/DEPLOYMENT.md)

## Production Notes

This is a professional production-grade scaffold, but production launch still requires:

- Installing dependencies
- Configuring real secrets
- Provisioning PostgreSQL
- Running migrations
- Configuring payment provider dashboards
- Setting public HTTPS webhook URLs
- Connecting real email/SMS/image providers
- Completing QA and security review
- Adding real business policies and compliance copy

## Verified Checks

The scaffold has been verified with:

```bash
npx prisma generate
npm run typecheck
npx prisma validate
npm run test
npm run build
```

For `prisma validate` and `next build`, set `DATABASE_URL`. A real running PostgreSQL database is required for runtime product/category/admin pages.

For Supabase, use the pooler URL as `DATABASE_URL` and the direct database URL as `DIRECT_URL`. Prisma migrations use `DIRECT_URL`.
