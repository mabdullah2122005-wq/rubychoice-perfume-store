# PROJECT MAP — Ruby Choice (perfume-store)

> **Read this before searching the codebase.** It is a complete index of every
> source file and the main flows. Use it to jump straight to the 1–3 files you
> need instead of grepping. If something here is wrong or missing, fix this file
> in the same change — a stale map is worse than none.

Lingerie e-commerce storefront (bras, panties, sets, nightwear, shapewear, camisoles) for Pakistan — relaunched from the original perfume store on branch `lingerie-store`. **LIVE** at rubychoice.com (Vercel + Neon Postgres).
Currency is PKR; all money is stored as **integer paisa** in `*Cents` fields.

## Stack

Next.js 16.2.10 App Router · React 19.2 · TypeScript · Tailwind v4 · Prisma 6.19
→ Neon Postgres · custom JWT auth (`jose` + `bcryptjs`, no NextAuth) ·
Stripe + PayFast · Resend email.

## Commands

| | |
|---|---|
| `npm run dev` | dev server on :3000 |
| `npm run build` | production build (also the typecheck — there is no separate `tsc` script) |
| `npm run lint` | eslint |
| `npm run db:push` | push schema to Neon (needs `DIRECT_DATABASE_URL`) |
| `npm run db:seed` | `node prisma/seed.js` — upserts the lingerie catalog from `prisma/lingerie-catalog.js`, unpublishes anything not in it (never deletes), admin user, WELCOME10 coupon |
| `npm run db:studio` | Prisma Studio |

`postinstall` runs `prisma generate` automatically.

## Data model — `prisma/schema.prisma` (168 lines, read it for field detail)

- **User** — email/passwordHash, `role` = `"CUSTOMER" | "ADMIN"` (plain string, no enum)
- **Product** — slug, `category` (one of `site.categories`), style, fabric, features (one per line), care, `tags` (JSON slugs from `site.tags`), `colors` (JSON `[{name,hex,image}]`), `sizeOptions` (JSON `["32B",…]`; empty = One Size), `priceCents` (same for every size/colour), stock (total), featured, published. Legacy perfume columns (productType, scentFamily, notes*, sizeMl, sizes) are kept with defaults so old rows still load — unused by the app.
- **Review** — guest-allowed; `@@unique([userId, productId])` limits logged-in users to one (NULL userIds are distinct in Postgres, so guests aren't capped)
- **WishlistItem** — logged-in favourites; guests use localStorage via `FavouritesProvider`
- **Order / OrderItem** — `orderNumber` autoincrement (shown as `RC-…`); status `PENDING|CONFIRMED|PAID|SHIPPED|DELIVERED|CANCELLED`; paymentMethod `COD|BANK|CARD`; OrderItem snapshots name/price at purchase time
- **Coupon** — `kind` = `PERCENT|FIXED`, usedCount vs maxUses
- **StoreSettings** — **singleton, id `"main"`**; `mode` = `LIVE|COMING_SOON|MAINTENANCE` + cover copy + announcement
- **NewsletterSubscriber**, **PasswordResetToken** (sha-256 of emailed token), **StockNotification** (back-in-stock waitlist), **ContactMessage**

## Main flows — follow these file chains

**Request pipeline** → [src/proxy.ts](src/proxy.ts) runs on every non-asset request:
nonce-based CSP, auth gate for `/account` + `/admin`, sets `x-nonce` and
`x-pathname` headers, redirects `/account/wishlist` → `/favourites`.
*(In Next 16 `proxy.ts` is what `middleware.ts` used to be.)*

**Auth** → [src/lib/auth.ts](src/lib/auth.ts) (JWT sign/verify, `SESSION_COOKIE`) ·
`src/app/api/auth/{login,register,logout,me,forgot,reset}/route.ts` ·
UI: [src/components/AuthForm.tsx](src/components/AuthForm.tsx), `ForgotPasswordForm.tsx`, `ResetPasswordForm.tsx`

**Cart** → [src/components/CartProvider.tsx](src/components/CartProvider.tsx) (client context + localStorage) →
`CartDrawer.tsx`, [src/app/cart/page.tsx](src/app/cart/page.tsx). Cart lines are `{id, size, color, quantity}` keyed by `cartLineId()`; variant helpers (`isValidVariant`, `variantLabel`, `imageFor`…) live in [src/lib/catalog.ts](src/lib/catalog.ts) and are shared by client and server.

**Catalog / shop** → collections (SEO landing pages `/shop/<slug>`) in [src/lib/collections.ts](src/lib/collections.ts) →
[src/app/shop/[collection]/page.tsx](src/app/shop/[collection]/page.tsx) + `shop/page.tsx` → [src/components/ShopView.tsx](src/components/ShopView.tsx)
(metadata, filtered views = noindex, JSON-LD) → `ShopFilters.tsx` + `InfiniteProductGrid.tsx` → `api/products`.
Query parsing/filters/sorts: [src/lib/product-query.ts](src/lib/product-query.ts). Product page: `app/product/[slug]/page.tsx` →
[src/components/ProductPurchase.tsx](src/components/ProductPurchase.tsx) (gallery + colour/size pickers + buy box + sticky mobile bar).
Sizing: [src/lib/size-charts.ts](src/lib/size-charts.ts) → `BraSizeCalculator.tsx`, `SizeCharts.tsx`, `SizeGuideDialog.tsx`, `app/size-guide/page.tsx`.
Guides (articles): [src/lib/guides.ts](src/lib/guides.ts) → `app/guides/page.tsx`, `app/guides/[slug]/page.tsx`.
Product photos: the `PHOTOS` map in [prisma/lingerie-catalog.js](prisma/lingerie-catalog.js) (photo per colour; first colour = main image) — placeholder Unsplash photos in `public/products/lingerie-photos/`; homepage editorial photos in `public/editorial/` (`hero-*.jpg` = the 2400px hero slides); collection tiles in `categoryPhotos` (src/lib/collections.ts).

**Checkout** → [src/app/checkout/page.tsx](src/app/checkout/page.tsx) →
[src/components/CheckoutForm.tsx](src/components/CheckoutForm.tsx) *(513 lines — the biggest file here)* →
[src/app/api/checkout/route.ts](src/app/api/checkout/route.ts) *(286 lines, order creation + provider branch)* →
either `api/webhooks/stripe/route.ts` or `api/payments/payfast/return/route.ts` →
[src/app/checkout/success/page.tsx](src/app/checkout/success/page.tsx) + `ClearCartOnSuccess.tsx`.
Payment helpers: [src/lib/payfast.ts](src/lib/payfast.ts), coupons in [src/lib/coupons.ts](src/lib/coupons.ts).
**With no Stripe/PayFast keys set, checkout falls back to demo/COD mode.**

**Storefront mode** → [src/lib/settings.ts](src/lib/settings.ts) reads the StoreSettings singleton;
[src/components/CoverPage.tsx](src/components/CoverPage.tsx) + `LaunchCountdown.tsx` render over the site when
mode ≠ LIVE; [src/app/layout.tsx](src/app/layout.tsx) decides using the `x-pathname` header.

**Admin (Shopify-style back office)** → [src/app/admin/layout.tsx](src/app/admin/layout.tsx) is the ADMIN role guard and
wraps every page in [src/components/admin/AdminShell.tsx](src/components/admin/AdminShell.tsx) (sidebar + top bar + phone drawer;
badge counts come from the layout). The root layout renders `/admin/*` WITHOUT the storefront header/footer/cart (`adminApp`).
Pages under `src/app/admin/`: `page.tsx` (Home: to-do list + 30-day snapshot) · `orders` (tabs, search, payment filter,
pagination, CSV) + `orders/[id]` (detail, fulfilment, WhatsApp confirm) + `orders/[id]/invoice` (printable) · `customers`
(segments, search, sort, CSV) + `customers/[email]` · `inventory` (stock, days left, waiting, inline restock) · `analytics`
(`?range=7|30|90|365`) · `marketing` (ad audiences CSV, UTM link builder, email campaign, pixels status) · `coupons`
(shown as "Discounts") · `reviews` · `messages` ("Inbox") · `products` (+`new`, `[id]/edit`) · `settings`.
Shared admin UI: [src/components/admin/ui.tsx](src/components/admin/ui.tsx) (PageHeader, Panel, Stat, Table, StatusBadge,
Pill, SearchForm, Pagination, BarList). Other admin components: `SalesChart.tsx` (column chart, hover/focus tooltip, table
view), `StockEditor.tsx`, `UtmBuilder.tsx`, `CampaignComposer.tsx`, `DeleteButton.tsx`, `PrintButton.tsx`,
`AdminDashboardView.tsx`, `ProductForm.tsx`, `SettingsForm.tsx`, `CouponForm.tsx`, `OrderManager.tsx`, `OrderStatusSelect.tsx`, `CouponActions.tsx`,
`DeleteProductButton.tsx`.
Admin data: [src/lib/admin-utils.ts](src/lib/admin-utils.ts) (WhatsApp links, CSV helpers, PKT date ranges, status styles) ·
[src/lib/admin-data.ts](src/lib/admin-data.ts) (orders filter, customers aggregation, inventory helpers) ·
[src/lib/admin-analytics.ts](src/lib/admin-analytics.ts) (sales KPIs + breakdowns; "sales" = all non-cancelled orders) ·
[src/lib/admin-dashboard.ts](src/lib/admin-dashboard.ts) (Home) · [src/lib/newsletter.ts](src/lib/newsletter.ts) (campaign
email + signed unsubscribe links, HMAC with AUTH_SECRET).
API: `api/admin/{products,orders,coupons,settings}/route.ts` (+ `[id]` variants) · `api/admin/export/[kind]` (CSV:
orders, customers, audience, subscribers, inventory) · `api/admin/marketing/email` (campaign / test send via Resend batch) ·
`api/admin/reviews/[id]` + `api/admin/messages/[id]` (DELETE) · public `api/newsletter/unsubscribe` (GET confirm, POST remove).

**Emails** → [src/lib/email.ts](src/lib/email.ts) (313 lines — all templates: order confirmation,
shipped, reset password, back-in-stock, contact + order alerts). Resend; no key = no-op.

## Directory reference

**`src/lib/`** — `db.ts` (Prisma singleton) · `auth.ts` · `admin-dashboard.ts` / `admin-analytics.ts` / `admin-data.ts` / `admin-utils.ts` (back office) · `newsletter.ts` · `email.ts` · `payfast.ts` ·
`coupons.ts` · `settings.ts` · `site.ts` (site URL/meta, shipping, categories, tags, size presets, colour palette) · `validation.ts` (all zod schemas) ·
`format.ts` (price/date formatting) · `http.ts` (fetch + response helpers) · `catalog.ts` (variant helpers) · `collections.ts` · `product-query.ts` · `size-charts.ts` · `guides.ts` ·
`rate-limit.ts` (in-memory limiter)

**`src/app/`** — storefront: `page.tsx` (homepage; the hero's slides — photo, text, links — are the `heroSlides` array at the top) · `shop` · `product/[slug]` · `cart` · `checkout` ·
`favourites` · `account` · `track` (order tracking) · `login`/`register`/`forgot`/`reset` ·
content pages: `about`, `contact`, `faq`, `shipping`, `returns`, `privacy`, `terms`, `size-guide`, `guides` ·
SEO: `sitemap.ts` (lists every collection + guide automatically), `robots.ts`, `manifest.ts`, `opengraph-image.tsx` (default share card)
(copy + keywords in `site.seo`; while the store is closed only `/` is indexable) · `not-found.tsx` · `error.tsx` (root error boundary, added)
· `loading.tsx` skeletons for `home`, `shop`, `product`, `checkout`, `favourites`, and
the three heaviest admin pages (`admin`, `admin/products`, `admin/orders`) ·
`globals.css` (all custom CSS/theme: ivory/claret/champagne tokens, square-cornered `.btn-*`, `.eyebrow`, `.ornament`, `.link-caps`) · `admin/not-found.tsx` for 404s inside admin

**`src/app/api/`** — `products` (+`[slug]`, `[slug]/reviews`, `[slug]/notify`, `by-ids`) ·
`orders` (+`track`) · `checkout` · `coupons` · `wishlist` · `newsletter` (+`unsubscribe`) · `contact` ·
`auth/*` · `admin/*` · `webhooks/stripe` · `payments/payfast/return`

**`src/components/`** — `Header.tsx` (sticky; turns to see-through frosted glass while a `[data-hero]` element is under/below it, i.e. the homepage slider) · `Footer.tsx` · `SearchBar.tsx` (249) ·
`ProductCard.tsx` (colour swatches + size select + quantity stepper + add to bag, right on the card) · `ProductPurchase.tsx` · `ShopView.tsx` · `InfiniteProductGrid.tsx` · `ShopFilters.tsx` ·
`BraSizeCalculator.tsx` · `SizeCharts.tsx` · `SizeGuideDialog.tsx` ·
`HeroSlider.tsx` (homepage full-width hero: autoplay 6.5s synced to the progress bars, pauses on hover/focus, swipe/drag, arrows, pause button; first slide's heading is the page H1) ·
`Lookbook.tsx` (homepage "Shop the look": photos with "+" hotspots that open a product card; looks = `lookConfig` in `app/page.tsx`, each photo is the linked product's catalog photo) ·
`Carousel.tsx` · `ReviewForm.tsx` · `StarRating.tsx` ·
`FavouriteButton.tsx` / `FavouritesProvider.tsx` / `FavouritesGrid.tsx` / `FavouritesReminder.tsx` ·
`RecentlyViewed.tsx` · `FreeShippingBar.tsx` · `NewsletterForm.tsx` · `BackInStockForm.tsx` ·
`ContactForm.tsx` · `TrackOrderForm.tsx` (196) · `WhatsAppButton.tsx` ·
`PolicyLayout.tsx` · `Skeleton.tsx` (loading primitives shared by `loading.tsx`) ·
`ToastProvider.tsx` + `useToast()` (monochrome toast layer wrapped in `app/layout.tsx`)

**`scripts/`** — `download-photos.mjs`, `generate-art.mjs` (perfume-era asset tooling) ·
`generate-lingerie-art.mjs` (writes the flat-lay SVGs in `public/products/lingerie/` + `public/banners/hero-*.svg`) ·
`switch-catalog.mjs` (production catalog switch-over: dry run by default, `--apply` upserts lingerie + unpublishes the rest; resets stock, so do not re-run on a live store) ·
`download-lingerie-photos.mjs` (fetches the placeholder Unsplash photos into `public/products/lingerie-photos/` + `public/editorial/`) ·
`apply-photos.mjs` (production: updates only product `image`/`colors` from the catalog and creates missing products; dry run by default, `--apply` writes) ·
`indexnow.mjs` (submits every sitemap URL to Bing/Yandex via IndexNow; key file in `public/`)

## Environment variables

`DATABASE_URL` (pooled Neon URL, runtime) · `DIRECT_DATABASE_URL` (direct URL, for `db push`) ·
`AUTH_SECRET` · `NEXT_PUBLIC_SITE_URL` · `STRIPE_SECRET_KEY` · `STRIPE_WEBHOOK_SECRET` ·
`PAYFAST_MERCHANT_ID` · `PAYFAST_SECURED_KEY` · `PAYFAST_BASE_URL` ·
`RESEND_API_KEY` · `EMAIL_FROM` · `ORDER_ALERT_EMAIL` · `SEED_ADMIN_EMAIL` · `SEED_ADMIN_PASSWORD`

⚠️ [.env.example](.env.example) lists every variable — Neon (pooled + direct
URLs), Stripe, PayFast, Resend, and seed admin credentials — so trust it
and `.env`, not earlier notes about SQLite.

## Don't read these

- `node_modules/`, `.next/`, `public/products/` — no answers in there
- `Ruby-Choice-Report.html` (375 lines) — a generated one-off report, not app code
