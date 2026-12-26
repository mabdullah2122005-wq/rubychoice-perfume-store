import { z } from "zod";
import { site, type TagSlug } from "./site";

const localImage = z
  .string()
  .trim()
  .max(300)
  .regex(/^\/[a-zA-Z0-9/._-]*$/, "Image must be a local path like /products/name.jpg.");

// bcrypt only uses the first 72 bytes of a password, so cap length there.
const password = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(72, "Password must be at most 72 characters.");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(60),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.").max(72),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Title is too short.").max(80),
  body: z.string().trim().min(10, "Review is too short.").max(1000),
  // Required for guests; ignored for signed-in users (their name is used).
  name: z.string().trim().min(2, "Please enter your name.").max(60).optional(),
});

export const newsletterSchema = z.object({ email });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(200),
  password,
});

export const stockNotifySchema = z.object({ email });

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email,
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

// The device's whole favourites list (FavouritesSync). 100 = MAX in FavouritesProvider.
export const wishlistSyncSchema = z.object({
  visitorId: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  productIds: z.array(z.string().min(1).max(40)).max(100),
});

// Pakistani mobile numbers (03XX-XXXXXXX or +92 3XX XXXXXXX) or a general
// international number — couriers call before delivery, so this is required.
const phone = z
  .string()
  .trim()
  .min(10, "Enter a valid phone number (e.g. 0300-1234567).")
  .max(17)
  .regex(/^\+?[0-9][0-9 -]{8,15}$/, "Enter a valid phone number (e.g. 0300-1234567).");

const cartItems = z
  .array(
    z.object({
      id: z.string().min(1).max(40),
      // Variant chosen by the shopper — checked against the product's real
      // options on the server ("One Size" / "" when the product has none).
      size: z.string().trim().min(1).max(20),
      color: z.string().trim().max(40),
      quantity: z.number().int().min(1).max(10),
    })
  )
  .min(1, "Your cart is empty.")
  .max(20);

// The bag checking its lines against today's stock and prices (api/cart).
export const cartCheckSchema = z.object({ items: cartItems });

const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,40}$/, "Enter a valid discount code.");

const attrText = (max: number) => z.string().trim().max(max).optional();

// Where the shopper came from (captured client-side from UTM tags/referrer).
export const attributionSchema = z
  .object({
    source: attrText(100),
    medium: attrText(100),
    campaign: attrText(150),
    content: attrText(150),
    referrer: attrText(200),
    landing: attrText(300),
  })
  .optional();

// Random client-generated id that links a checkout draft to its order.
const draftToken = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);

export const checkoutSchema = z.object({
  items: cartItems,
  couponCode: couponCode.optional().or(z.literal("")),
  attribution: attributionSchema,
  draftToken: draftToken.optional(),
  paymentMethod: z.enum(site.paymentMethods),
  customer: z.object({
    email,
    name: z.string().trim().min(2).max(80),
    phone,
    addressLine1: z.string().trim().min(3).max(120),
    addressLine2: z.string().trim().max(120).optional().or(z.literal("")),
    city: z.string().trim().min(1).max(80),
    province: z.string().trim().max(60).optional().or(z.literal("")),
    // Optional, as on most Pakistani stores: many shoppers don't know theirs.
    postalCode: z.string().trim().max(20).optional().or(z.literal("")),
    country: z.string().trim().min(2).max(60).optional().or(z.literal("")),
    // Optional delivery instructions ("call before coming", landmark…).
    note: z.string().trim().max(300).optional().or(z.literal("")),
  }),
});

// Checkout draft autosave (abandoned-checkout recovery). Everything but the
// token and cart is optional: it's saved as the shopper types.
export const checkoutDraftSchema = z.object({
  token: draftToken,
  email: z.string().trim().toLowerCase().max(254).optional().or(z.literal("")),
  phone: z.string().trim().max(17).optional().or(z.literal("")),
  name: z.string().trim().max(80).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  items: cartItems,
});

// Back-office: an abandoned-checkout reminder was sent (WhatsApp is opened
// by the admin's own phone; email is sent by the server).
export const draftReminderSchema = z.object({ channel: z.enum(["whatsapp", "email"]) });

// Back-office: automatic discount ("Buy 2, save 10%").
export const autoDiscountSchema = z
  .object({
    name: z.string().trim().min(3, "Give it a short name shoppers will see.").max(60),
    kind: z.enum(["PERCENT", "FIXED"]),
    value: z.number().int().min(1).max(10_000_000),
    minQuantity: z.number().int().min(0).max(50),
    minSubtotalCents: z.number().int().min(0).max(100_000_000),
    combinesWithCoupons: z.boolean(),
    active: z.boolean(),
    startsAt: z.coerce.date().nullable().optional(),
    endsAt: z.coerce.date().nullable().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.kind === "PERCENT" && d.value > 90) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Percentage discounts are capped at 90%." });
    }
    if (d.minQuantity === 0 && d.minSubtotalCents === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["minQuantity"], message: "Set a minimum number of items or a minimum order amount." });
    }
    if (d.startsAt && d.endsAt && d.endsAt <= d.startsAt) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAt"], message: "The end date must be after the start date." });
    }
  });

export const autoDiscountUpdateSchema = z.object({ active: z.boolean() });

// Back-office: order tags and timeline comments.
export const orderTagsSchema = z.object({
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(30).regex(/^[\p{L}\p{N} _-]+$/u, "Tags: letters, numbers, spaces, - and _."))
    .max(12),
});

export const orderCommentSchema = z.object({
  message: z.string().trim().min(1, "Write a comment.").max(1000),
});

// Back-office: staff accounts (owner only).
export const STAFF_AREA_KEYS = ["orders", "products", "customers", "analytics", "marketing", "discounts", "reviews", "inbox", "finance"] as const;

export const staffCreateSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(60),
  email,
  // Required for a new account; ignored when promoting an existing customer.
  password: password.optional().or(z.literal("")),
  areas: z.array(z.enum(STAFF_AREA_KEYS)).min(1, "Pick at least one area.").max(STAFF_AREA_KEYS.length),
});

export const staffUpdateSchema = z.object({
  areas: z.array(z.enum(STAFF_AREA_KEYS)).min(1, "Pick at least one area.").max(STAFF_AREA_KEYS.length),
});

// Back-office: tracking pixels. Strict formats — these IDs are written into
// inline scripts, so nothing but the expected characters is allowed.
export const pixelSettingsSchema = z.object({
  metaPixelId: z.string().trim().regex(/^(\d{8,20})?$/, "Meta Pixel ID is 8–20 digits."),
  ga4Id: z.string().trim().toUpperCase().regex(/^(G-[A-Z0-9]{4,15})?$/, "Google Analytics ID looks like G-XXXXXXXXXX."),
  tiktokPixelId: z.string().trim().toUpperCase().regex(/^([A-Z0-9]{10,30})?$/, "TikTok Pixel ID is 10–30 letters and numbers."),
});

export const productSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers, hyphens."),
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(140),
  description: z.string().trim().min(10).max(4000),
  category: z.enum(site.categories),
  style: z.string().trim().max(60),
  fabric: z.string().trim().max(200),
  features: z.string().trim().max(1500),
  care: z.string().trim().max(400),
  tags: z.array(z.enum(site.tags.map((t) => t.slug) as [TagSlug, ...TagSlug[]])).max(13),
  // Sizes the shopper picks from, e.g. ["32B","34B"] or ["S","M","L"].
  // Empty = One Size.
  sizeOptions: z.array(z.string().trim().min(1).max(20).regex(/^[^|]+$/, "Sizes can't contain “|”.")).max(100),
  colors: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40).regex(/^[^|]+$/, "Colour names can't contain “|”."),
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a hex code like #f4c9cf."),
        image: localImage.or(z.literal("")),
        // Extra photos of this colour (back, detail…); the card fades to the first on hover.
        images: z.array(localImage).max(8).optional(),
      })
    )
    .max(12),
  // Extra photos for a product without colours.
  images: z.array(localImage).max(8).optional(),
  // Pieces in stock per size × colour (lib/inventory.ts). The total and the
  // sold-out sizes are worked out from these. `was` = what the form loaded.
  variants: z
    .array(
      z.object({
        size: z.string().trim().min(1).max(20),
        color: z.string().trim().max(40),
        stock: z.number().int().min(0, "Stock can't be below 0.").max(100_000),
        was: z.number().int().min(0).max(1_000_000).nullable().optional(),
      })
    )
    .max(1200)
    .optional(),
  priceCents: z.number().int().min(100).max(10_000_000),
  compareAtCents: z.number().int().min(100).max(10_000_000).nullable().optional(),
  // What the business pays per piece (owner/finance only; ignored otherwise).
  costCents: z.number().int().min(0).max(10_000_000).nullable().optional(),
  // One total — only for products without per-size stock (inventory page).
  stock: z.number().int().min(0).max(1_000_000).optional(),
  image: localImage,
  featured: z.boolean(),
  published: z.boolean(),
});

export const orderStatusSchema = z.object({
  status: z.enum(site.orderStatuses),
  // Optional courier details, captured when an order is marked SHIPPED.
  courierName: z.string().trim().max(60).optional().or(z.literal("")),
  trackingNumber: z.string().trim().max(80).optional().or(z.literal("")),
});

// Admin → Orders → "Add tracking numbers": one order per line, e.g.
// "RC-482917 TCS123456789" (paste from the courier's booking sheet).
export const bulkShipSchema = z.object({
  courierName: z.string().trim().min(1, "Choose the courier.").max(60),
  lines: z.string().max(20_000).refine((s) => s.trim().length > 0, "Paste at least one line."),
  /** true = only check the lines and show what would happen. */
  dryRun: z.boolean().optional(),
});

// Customer's private order page (/order/<token>): confirm or cancel a COD order.
export const orderResponseSchema = z.object({
  token: z.string().trim().max(40),
  action: z.enum(["confirm", "cancel"]),
});

// Admin order page: send a WhatsApp message again through the API.
export const orderWhatsAppSchema = z.object({
  action: z.enum(["confirm-request", "shipped"]),
});

// Client-side "Apply code" preview — the discount is still recomputed at checkout.
export const couponPreviewSchema = z.object({
  code: couponCode,
  items: cartItems,
});

export const couponSchema = z
  .object({
    code: couponCode,
    kind: z.enum(["PERCENT", "FIXED"]),
    value: z.number().int().min(1).max(10_000_000),
    minSubtotalCents: z.number().int().min(0).max(100_000_000),
    maxUses: z.number().int().min(1).max(1_000_000).nullable().optional(),
    expiresAt: z.coerce.date().nullable().optional(),
    active: z.boolean(),
  })
  .superRefine((coupon, ctx) => {
    if (coupon.kind === "PERCENT" && coupon.value > 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Percentage discounts are capped at 90%.",
      });
    }
  });

export const couponUpdateSchema = z.object({
  active: z.boolean(),
});

// Guest order tracking: order number (e.g. RC-10042) + the email or phone used.
export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(1).max(40),
  contact: z.string().trim().min(5).max(254),
});

// Back-office email campaign to newsletter subscribers (admin/marketing).
export const campaignSchema = z.object({
  subject: z.string().trim().min(3, "Subject is too short.").max(120),
  heading: z.string().trim().min(2, "Heading is too short.").max(120),
  body: z.string().trim().min(10, "Message is too short.").max(5000),
  ctaLabel: z.string().trim().max(40).optional().or(z.literal("")),
  ctaUrl: z
    .string()
    .trim()
    .max(300)
    .regex(/^(\/|https:\/\/)/, "Button link must start with / or https://")
    .optional()
    .or(z.literal("")),
  // true = send only to the signed-in admin, as a preview.
  test: z.boolean(),
});

export const storeSettingsSchema = z.object({
  mode: z.enum(["LIVE", "COMING_SOON", "MAINTENANCE"]),
  coverTitle: z.string().trim().max(120),
  coverMessage: z.string().trim().max(1000),
  launchAt: z.coerce.date().nullable().optional(),
  announcement: z.string().trim().max(200),
});

// ---------------------------------------------------------------------------
// Back-office: finance & partners (/admin/finance). Amounts arrive in paisa.
// Labels for these keys live in src/lib/finance.ts.
// ---------------------------------------------------------------------------
export const EXPENSE_CATEGORY_KEYS = [
  "STOCK", "PACKAGING", "DELIVERY", "ADS", "CONTENT", "WEBSITE", "SALARIES", "RENT",
  "FEES", "REFUNDS", "TAX", "EQUIPMENT", "TRAVEL", "OFFICE", "OTHER",
] as const;
export const INCOME_CATEGORY_KEYS = ["OFFLINE_SALE", "WHOLESALE", "REFUND_RECEIVED", "OTHER_INCOME"] as const;
export const PAYMENT_METHOD_KEYS = ["CASH", "BANK", "JAZZCASH", "EASYPAISA", "CARD", "OTHER"] as const;
export const DOCUMENT_KIND_KEYS = ["AGREEMENT", "INVOICE", "RECEIPT", "BANK", "TAX", "LICENCE", "REPORT", "OTHER"] as const;

/** "2026-12-08" — a calendar day in Pakistan time. */
const dayString = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Pick a date.");
/** "2026-12" */
export const monthString = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month looks like 2026-12.");
const moneyCents = z.number().int().min(1, "Enter an amount.").max(2_000_000_000, "That amount is too large.");
const cuidId = z.string().regex(/^[a-z0-9]{20,40}$/i, "Invalid id.");

export const financeEntrySchema = z
  .object({
    type: z.enum(["EXPENSE", "INCOME"]),
    date: dayString,
    category: z.string(),
    description: z.string().trim().min(2, "Describe it in a few words.").max(200),
    amountCents: moneyCents,
    method: z.enum(PAYMENT_METHOD_KEYS),
    vendor: z.string().trim().max(100),
    paidByPartnerId: cuidId.nullable(),
    recurring: z.boolean(),
    fileId: cuidId.nullable(),
  })
  .superRefine((e, ctx) => {
    const keys: readonly string[] = e.type === "EXPENSE" ? EXPENSE_CATEGORY_KEYS : INCOME_CATEGORY_KEYS;
    if (!keys.includes(e.category)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["category"], message: "Pick a category." });
    }
    if (e.type === "INCOME" && e.paidByPartnerId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["paidByPartnerId"], message: "Only expenses can be paid by a partner." });
    }
  });

export const partnerRowSchema = z.object({
  id: cuidId.optional(),
  name: z.string().trim().min(2, "Partner name is too short.").max(60),
  email,
  phone: z.string().trim().max(30),
  shareBps: z.number().int().min(0).max(10_000),
  active: z.boolean(),
  joinedOn: dayString,
});

/** Save all partners at once; active shares must add up to exactly 100%. */
export const partnersSaveSchema = z
  .object({ partners: z.array(partnerRowSchema).min(1, "Add at least one partner.").max(10) })
  .superRefine((v, ctx) => {
    const total = v.partners.filter((p) => p.active).reduce((s, p) => s + p.shareBps, 0);
    if (total !== 10_000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["partners"],
        message: `Active partners' shares add up to ${(total / 100).toFixed(2)}% — they must total exactly 100%.`,
      });
    }
    const emails = v.partners.map((p) => p.email);
    if (new Set(emails).size !== emails.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["partners"], message: "Two partners have the same email." });
    }
  });

export const partnerPrefsSchema = z.object({
  emailOrders: z.boolean(),
  emailMoney: z.boolean(),
  emailStore: z.boolean(),
  dailySummary: z.boolean(),
  monthlyReport: z.boolean(),
});

export const capitalSchema = z.object({
  partnerId: cuidId,
  kind: z.enum(["CONTRIBUTION", "WITHDRAWAL"]),
  amountCents: moneyCents,
  date: dayString,
  method: z.enum(PAYMENT_METHOD_KEYS),
  note: z.string().trim().max(200),
});

export const documentSchema = z.object({
  title: z.string().trim().min(2, "Give it a title.").max(120),
  kind: z.enum(DOCUMENT_KIND_KEYS),
  date: dayString,
  notes: z.string().trim().max(1000),
  link: z
    .string()
    .trim()
    .max(500)
    .regex(/^(https:\/\/\S+)?$/, "Links must start with https://"),
  fileId: cuidId.nullable(),
});

export const financeSettingsSchema = z.object({
  profitMethod: z.enum(["SIMPLE", "COGS"]),
  openingCashCents: z.number().int().min(-2_000_000_000).max(2_000_000_000),
  // partialRecord: zod 4's z.record(enum) would demand every category.
  budgets: z.partialRecord(z.enum(EXPENSE_CATEGORY_KEYS), z.number().int().min(0).max(2_000_000_000)),
});

export const productCostSchema = z.object({
  costs: z
    .array(z.object({ id: cuidId, costCents: z.number().int().min(0).max(10_000_000).nullable() }))
    .min(1)
    .max(500),
});

export const reportSendSchema = z.object({ month: monthString });