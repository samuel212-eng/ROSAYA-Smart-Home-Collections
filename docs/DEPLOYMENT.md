# Deployment Guide

## Recommended Production Topology

- Frontend and API: Vercel
- Database: Neon or Supabase PostgreSQL
- Images: Cloudinary or AWS S3
- Background jobs: Inngest, Trigger.dev, or a worker on Railway/Render
- Error monitoring: Sentry
- Analytics: Google Analytics 4 and server-side conversion events

## Vercel

1. Push the repo to GitHub.
2. Create a Neon/Supabase PostgreSQL database.
3. Add environment variables from `.env.example`.
4. Run migrations:

```bash
npx prisma migrate deploy
npx prisma db seed
```

5. Deploy on Vercel.

## M-Pesa Callback

Set:

```text
MPESA_CALLBACK_URL=https://your-production-domain.com/api/webhooks/mpesa
```

Use Safaricom Daraja production credentials for production mode.

## Kopo Kopo

Set:

```text
KOPOKOPO_CALLBACK_URL=https://your-production-domain.com/api/webhooks/kopokopo
KOPOKOPO_SEND_MONEY_CALLBACK_URL=https://your-production-domain.com/api/webhooks/kopokopo
```

Configure Kopo Kopo OAuth credentials:

```text
KOPOKOPO_CLIENT_ID=
KOPOKOPO_CLIENT_SECRET=
KOPOKOPO_TILL_NUMBER=
KOPOKOPO_PAYBILL_NUMBER=
```

The backend supports:

- Customer STK Push through Kopo Kopo incoming payments
- Payment links
- Manual till instructions
- Manual paybill instructions
- Webhook confirmation
- Admin send-money transfers
- Webhook subscriptions can be created in Kopo Kopo for till/paybill transaction events.

## Stripe Webhook

Set your Stripe webhook endpoint:

```text
https://your-production-domain.com/api/webhooks/stripe
```

Subscribe to checkout and payment intent events.

## Production Checklist

- Strong secrets
- HTTPS only
- Database backups
- Sentry/error reporting
- WAF/rate limiting
- Admin MFA
- Real email/SMS provider credentials
- Real shipping courier integration
- Payment reconciliation process
