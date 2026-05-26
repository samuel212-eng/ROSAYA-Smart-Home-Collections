# ROSAYA Smart Home Collections

A static smart home ecommerce marketplace inspired by the broad shopping workflows of Jumia and Amazon, with its own ROSAYA brand direction.

Features:
- Product search, category filters, price filter, deal filter, and ROSAYA Express filter
- Product sorting by featured, price, rating, and discount
- Product cards with seller, rating, sold count, discount, and delivery badges
- Wishlist buttons, quick-view product modal, cart drawer, quantity controls, and checkout summary
- Deals, category rail, room-builder, and support sections
- User registration, login, sessions, and customer order history
- Admin dashboard at `/admin.html`
- JSON-backed product, order, payment, receipt, delivery, user, and session data
- Inventory checks before checkout and stock reduction after paid M-Pesa callbacks
- Persistent M-Pesa payment records and queued email/SMS receipt records
- Delivery tracking records with tracking numbers
- Basic production hardening: secure headers, protected data files, httpOnly cookies, password hashing, and API rate limiting

## Running locally

```bash
npm start
```

Then open `http://localhost:3000`.

Admin dashboard:

```text
http://localhost:3000/admin.html
```

Default local admin credentials are created if no admin exists:

```text
Email: admin@rosaya.local
Password: AdminPass123
```

Change these in `.env` before production.

## M-Pesa setup

1. Copy `.env.example` to `.env`.
2. Add your Safaricom Daraja consumer key, consumer secret, Lipa na M-Pesa shortcode, passkey, and public callback URL.
3. Use a public HTTPS callback URL for real STK callbacks. For local testing, expose your local server with a tunnel and set `MPESA_CALLBACK_URL` to `https://your-tunnel-domain/api/mpesa/callback`.

The backend includes:
- `POST /api/checkout/mpesa` to start an STK Push
- `POST /api/mpesa/callback` to receive Daraja payment results
- `GET /api/checkout/status/:checkoutRequestId` to let the frontend poll payment status
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`
- `GET /api/orders` for customer order history
- `GET /api/admin/*` endpoints for products, orders, payments, deliveries, and dashboard summary

Email/SMS receipt records are queued into `data/receipts.json`. To send real email or SMS, connect this queue to a provider such as SendGrid, Mailgun, Africa's Talking, Twilio, or Safaricom messaging APIs.
