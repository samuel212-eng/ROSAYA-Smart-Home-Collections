# ROSAYA API

## Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Auth uses secure httpOnly JWT cookies. Google OAuth is configured through NextAuth-compatible database models and environment variables.

## Products

- `GET /api/products?q=&category=&brand=&minPrice=&maxPrice=&rating=&inStock=&sort=&page=&limit=`
- `GET /api/products/:slug`
- `GET /api/search/suggestions?q=`

## Checkout

- `POST /api/checkout`

```json
{
  "email": "customer@example.com",
  "phone": "0712345678",
  "provider": "MPESA",
  "items": [{ "productId": "product-id", "quantity": 1 }]
}
```

Supported providers: `MPESA`, `KOPOKOPO`, `STRIPE`, `PAYPAL`.

For Kopo Kopo, add:

```json
{
  "provider": "KOPOKOPO",
  "kopokopoMethod": "STK_PUSH"
}
```

Supported `kopokopoMethod` values:

- `STK_PUSH`
- `PAYMENT_LINK`
- `MANUAL_TILL`
- `MANUAL_PAYBILL`

## Webhooks

- `POST /api/webhooks/mpesa`
- `POST /api/webhooks/kopokopo`
- `POST /api/webhooks/stripe`

## Admin

- `GET /api/admin/overview`
- `GET /api/admin/products`
- `POST /api/admin/products`
- `GET /api/admin/orders`
- `GET /api/admin/users`
- `POST /api/admin/kopokopo/send-money`

`POST /api/admin/kopokopo/send-money` supports Kopo Kopo transfers to mobile wallets, tills, paybills, bank accounts, and merchant accounts. This is admin-only because it moves money out of the merchant account.

Admin routes require `ADMIN` or `MODERATOR` role depending on the operation.
