import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128)
});

export const productQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  rating: z.coerce.number().optional(),
  inStock: z.coerce.boolean().optional(),
  sort: z.enum(["featured", "price-asc", "price-desc", "rating", "newest"]).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(60).default(24)
});

export const checkoutSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(9),
  addressId: z.string().optional(),
  address: z
    .object({
      fullName: z.string().min(2),
      phone: z.string().min(9),
      line1: z.string().min(3),
      line2: z.string().optional(),
      city: z.string().min(2),
      region: z.string().optional(),
      country: z.string().default("KE"),
      postalCode: z.string().optional()
    })
    .optional(),
  items: z.array(z.object({ productId: z.string().min(1).max(64), quantity: z.number().int().positive().max(50) })).min(1).max(50),
  couponCode: z.string().optional(),
  provider: z.enum(["STRIPE", "PAYPAL", "MPESA", "KOPOKOPO"]),
  kopokopoMethod: z.enum(["STK_PUSH", "PAYMENT_LINK", "MANUAL_TILL", "MANUAL_PAYBILL"]).optional()
});

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160).optional(),
  sku: z.string().trim().min(2).max(64),
  description: z.string().trim().min(10).max(10_000),
  price: z.coerce.number().int().positive().max(10_000_000),
  compareAtPrice: z.coerce.number().int().positive().max(10_000_000).optional().nullable(),
  images: z.array(z.string().url()).max(20).default([]),
  colors: z.array(z.string().max(40)).max(30).default([]),
  sizes: z.array(z.string().max(40)).max(30).default([]),
  tags: z.array(z.string().max(40)).max(30).default([]),
  categoryId: z.string().min(1),
  brandId: z.string().min(1).optional().nullable(),
  stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
  lowStockAt: z.coerce.number().int().min(0).max(1_000_000).default(10)
});

export const kopokopoSendMoneySchema = z.object({
  amount: z.number().int().positive().optional(),
  currency: z.string().default("KES"),
  sourceIdentifier: z.string().optional(),
  destination: z.object({
    type: z.enum(["mobile_wallet", "till", "paybill", "bank_account", "merchant_account"]),
    reference: z.string().optional(),
    phoneNumber: z.string().optional(),
    tillNumber: z.string().optional(),
    paybillNumber: z.string().optional(),
    accountNumber: z.string().optional(),
    bankBranchRef: z.string().optional(),
    accountName: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional()
  }),
  metadata: z.record(z.string(), z.string()).optional()
});

export const reviewSchema = z.object({
  productId: z.string(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(100).optional(),
  body: z.string().max(2000).optional()
});
