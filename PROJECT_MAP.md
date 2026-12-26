# PROJECT MAP — Ruby Choice (perfume-store)

> **Read this before searching the codebase.** It is a complete index of every
> source file and the main flows. Use it to jump straight to the 1–3 files you
> need instead of grepping. If something here is wrong or missing, fix this file
> in the same change — a stale map is worse than none.

Lingerie e-commerce storefront (bras, panties, sets, nightwear, shapewear, camisoles) for Pakistan — relaunched from the original perfume store on branch `lingerie-store`. **LIVE** at rubychoice.com (Vercel + Neon Postgres).
Currency is PKR; all money is stored as **integer paisa** in `*Cents` fields.

## Stack

Next.js 16.3.8 App Router (not below 16.3: on 16.2 a page opened with `?…` kept that address, so a second header search or a menu link to the same page did nothing) · React 19.2 · TypeScript · Tailwind v4 · Prisma 6.19
→ Neon Postgres · custom JWT auth (`jose` + `bcryptjs`, no NextAuth) ·
Stripe + PayFast · Resend email.

## Commands

| | |
|---|---|
| `npm run dev` | dev server on :3000 |
| `npm run build` | production build (also the typecheck — there is no separate `tsc` script) |
| `npm run lint` | eslint |
| `npm run db:push` | push schema to Neon (needs `DIRECT_DATABASE_URL`) |
| `npm run db:seed` | `node prisma/seed.js` — admin user + WELCOME10 coupon; the sample lingerie catalog (`prisma/lingerie-catalog.js`) is seeded **only into a local database** (localhost/127.0.0.1), never production, where real products are added in /admin/products |
| `npm run db:studio` | Prisma Studio |

`postinstall` runs `prisma generate` automatically.

## Data model — `prisma/schema.prisma` (168 lines, read it for field detail)

- **User** — email/passwordHash, `role` = `"CUSTOMER" | "STAFF" | "ADMIN"` (plain string, no enum); STAFF has `permissions` (JSON list of admin areas, see `src/lib/staff.ts`); ADMIN = the owner
- **Product** — slug, `category` (one of `site.categories`), style, fabric, features (one per line), care, `tags` (JSON slugs from `site.tags`), `colors` (JSON `[{name,hex,image,images?}]` — `images` = extra photos of that colour; the card fades to the first on hover), `images` (JSON extra photos of a product WITHOUT colours), `sizeOptions` (JSON `["32B",…]`; empty = One Size), `soldOut` (JSON `"size|colour"` keys at 0 stock — worked out from the variant rows; crossed out on the store, refused at checkout), `priceCents` (same for every size/colour), stock (total of the variant rows), featured, published.
- **ProductVariant** — pieces in stock per size × colour (`@@unique([productId,size,color])`; colour `""` / size `"One Size"` when the product has none). Products with no rows are older ones that keep one total in `Product.stock` until edited. All changes go through [src/lib/inventory.ts](src/lib/inventory.ts). `Order.stockHeld` (true = its items are taken out of stock; null = placed before tracking, never touched) and `OrderItem.size`/`color` let a cancel put the right size back.
- **MediaFile** — product photos uploaded in the back office (bytes, ≤4 MB, JPG/PNG/WebP), public at `/api/media/<id>.<ext>`. Legacy perfume columns (productType, scentFamily, notes*, sizeMl, sizes) are kept with defaults so old rows still load — unused by the app.
- **Review** — guest-allowed; `@@unique([userId, productId])` limits logged-in users to one (NULL userIds are distinct in Postgres, so guests aren't capped)
- **Favourite** — copy of every shopper's hearts (guest or signed in), one row per device (`visitorId`) × product. The real
  list lives in localStorage (`FavouritesProvider`); `FavouritesSync` posts it to `api/wishlist`. Shown as "Customer wishlist"
  on the admin home ([src/lib/favourites.ts](src/lib/favourites.ts) + `WishlistPanel.tsx`) and on the customer page
- **WishlistItem** — unused (replaced by Favourite)
- **SKUs** — `Product.sku` (e.g. `BR012`), `ProductVariant.sku` (`BR012-BLK-34B`), both unique, given once by [src/lib/sku.ts](src/lib/sku.ts) `assignSkus()` when a product is saved and never changed; `OrderItem.sku` = the code at purchase time.
- **Order / OrderItem** — `orderNumber` autoincrement, shown scrambled with a check digit as `RC-413377` (`formatOrderNumber` / `parseOrderNumber` in format.ts: unique, not guessable in sequence, typos rejected); status `PENDING|CONFIRMED|PAID|SHIPPED|DELIVERED|CANCELLED` (COD orders start PENDING until the customer confirms); paymentMethod `COD|BANK|CARD|PAYFAST`; OrderItem snapshots name/price at purchase time. `discountCents` = automatic + code discount (`autoDiscountName/Cents` hold the automatic part); `customerNote`, `tags` (JSON list), attribution `utmSource/utmMedium/utmCampaign/utmContent/referrer/landingPage`
- **OrderEvent** — order timeline: `kind` = `CREATED|STATUS|NOTE|TAGS|PAYMENT|EMAIL|WHATSAPP`, message, actor (staff email / "customer" / provider)
- **WhatsAppMessage** — every Cloud API message in/out (`direction` OUT|IN, `kind` CONFIRM|REMINDER|SHIPPED|REPLY|INBOUND, `status` SENT|DELIVERED|READ|FAILED|RECEIVED, Meta's `waId` unique = webhook dedupe)
- **AutomaticDiscount** — no-code cart discount (`PERCENT|FIXED`, minQuantity / minSubtotalCents, optional dates, `combinesWithCoupons`)
- **CheckoutDraft** — abandoned-checkout autosave keyed by a random client `token`; `recoveredAt`/`orderId` once ordered, `remindedAt`; deleted after 60 days
- **EmailCampaign** — history of real (non-test) newsletter sends
- **Coupon** — `kind` = `PERCENT|FIXED`, usedCount vs maxUses
- **StoreSettings** — **singleton, id `"main"`**; `mode` = `LIVE|COMING_SOON|MAINTENANCE` + cover copy + announcement + pixel IDs (`metaPixelId`, `ga4Id`, `tiktokPixelId`; empty = off)
- **NewsletterSubscriber**, **PasswordResetToken** (sha-256 of emailed token), **StockNotification** (back-in-stock waitlist), **ContactMessage**
- Finance: **Partner** (name/email, `shareBps` 10000 = 100%, active, joinedAt, 5 email-preference booleans) · **FinanceEntry** (`type` `EXPENSE|INCOME`, category keys in validation.ts, `paidByPartnerId` = paid from a partner's pocket, `recurring` → copies carry `recurringFromId`, `fileId`) · **PartnerTransaction** (`CONTRIBUTION|WITHDRAWAL`) · **BusinessDocument** · **StoredFile** (uploaded receipts/docs as bytes, ≤4 MB) · **FinanceReport** (per month: frozen JSON snapshot + `sentAt`) · **FinanceSettings** (singleton `"main"`: `profitMethod` `SIMPLE|COGS`, opening cash, budgets, `reportsFrom`, `lastDigestAt`) · **ActivityEvent** (business feed: area, kind, title/body/href, actor, `notify` group, `quiet`). Also `Product.costCents`, `OrderItem.costCents` (frozen when a month's report is sent), `User.notificationsSeenAt` (bell)

## Main flows — follow these file chains

**Request pipeline / speed** → shop pages are pre-built and served from Vercel's CDN; only private pages render per request.
- Route groups (URLs unchanged): `src/app/(shop)/` = home, shop, product, cart, favourites, track, guides, content pages — static/ISR
  (`revalidate = 3600`), closed-store cover applied · `(secure)/` = `account`, `checkout` (`connection()` → per request, noindex, cover applied) ·
  `(auth)/` = `login`, `register`, `forgot`, `reset` (per request, noindex, never covered so the owner can sign in) · `admin/` unchanged.
  Each group layout renders [src/components/Storefront.tsx](src/components/Storefront.tsx) (header, footer, cart drawer, WhatsApp,
  welcome offer, pixels, preview banner, or `CoverPage` when closed). The root [src/app/layout.tsx](src/app/layout.tsx) only has
  fonts, JSON-LD and the client providers (SessionProvider → Cart → Favourites → Toast) and reads no cookies/headers.
- [src/proxy.ts](src/proxy.ts) runs ONLY on `/admin /account /checkout /login /register /forgot /reset` (list in
  [src/lib/csp.ts](src/lib/csp.ts) `PRIVATE_PAGE_PREFIXES`): strict nonce CSP, auth gate for `/account` + `/admin`, `x-nonce`,
  `/account/wishlist` → `/favourites`. Public pages get a fixed CSP from `next.config.ts` (`publicPageCsp()`: inline scripts allowed
  + the pixel hosts) because a pre-built page can't carry a per-request nonce. *(In Next 16 `proxy.ts` is what `middleware.ts` used to be.)*
  `next.config.ts` keeps `turbopackFileSystemCacheForBuild: false`: with that cache on, a deploy went live with an old `globals.css` (2026-12-20). After editing `globals.css`, check the live CSS file contains the change.
  `next.config.ts` also 301-redirects `www.rubychoice.com` and `rubychoice.vercel.app` (except `/api/*`, for crons/webhooks) to `https://rubychoice.com`.
- Who is signed in is fetched in the browser: [src/components/SessionProvider.tsx](src/components/SessionProvider.tsx) (`useSession()`,
  one `api/auth/me` call per page load; `NotForStaff` hides the welcome offer + pixels from owner/staff) → Header account/Admin links, ReviewForm.
- Data caches ([src/lib/catalog-cache.ts](src/lib/catalog-cache.ts), `unstable_cache`, tag `catalog`): collection counts (empty
  collections are hidden from the menu/homepage and noindexed), shop first page, product page data, category tile photos, published
  slugs. `revalidateTag("catalog","max")` (stale-while-revalidate) is called by admin product/order/review routes, the public review
  POST and `inventory.ts` (`refreshCachedPages`) whenever stock changes. Settings use tag `settings` (`getStorefrontSettings()` in
  settings.ts); `invalidateSettingsCache()` expires it at once. Don't add `dynamicParams = false` to a pre-built dynamic route —
  Next then answers 404 when it rebuilds the page after a revalidate.
- Shop filters/search run in the browser: `ShopFilters.tsx` writes the URL with `history.replaceState` →
  [src/components/ShopResults.tsx](src/components/ShopResults.tsx) fetches `api/products?…` (CDN-cached 60s, `s-maxage`). Product pages
  read `?color=` in the browser (ProductPurchase), so every product URL is one pre-built page.

**Auth** → [src/lib/auth.ts](src/lib/auth.ts) (JWT sign/verify, `SESSION_COOKIE`) ·
`src/app/api/auth/{login,register,logout,me,forgot,reset}/route.ts` ·
UI: [src/components/AuthForm.tsx](src/components/AuthForm.tsx), `ForgotPasswordForm.tsx`, `ResetPasswordForm.tsx`

**Cart** → [src/components/CartProvider.tsx](src/components/CartProvider.tsx) (client context + localStorage) →
`CartDrawer.tsx`, [src/app/(shop)/cart/page.tsx](src/app/(shop)/cart/page.tsx) (both show automatic-discount savings + "add 1 more" hint via `CartSavings.tsx` ← public `api/discounts`; no product suggestions in the bag, the owner removed them 2026-12-26). `replaceItems()` restores a saved cart. **Bag check:** CartProvider compares the bag with today's stock and prices through public `api/cart` (read only) when it loads, when a line is added, when the bag opens and when the shopper comes back to the tab; the rules and the wording are in [src/lib/cart-check.ts](src/lib/cart-check.ts) (pure `applyCartCheck()`: drops sold-out lines, caps quantities, updates prices), shown by `CartNotices.tsx` (bag panel, /cart, and floating on every other page incl. checkout). `maxFor(lineId)` = pieces in stock (max 10) switches "+" off. A failed check changes nothing; checkout always checks again. `ready` is false until the saved bag has been read. CheckoutForm works a discount code out again whenever the bag changes (button off meanwhile); the thank-you page only confirms a real order and empties the bag once per order (`rc-cleared-order`). Two open tabs follow each other's bag (storage event). `addItem(…, { open: false })` adds without sliding the bag open ("Buy now"). Cart lines are `{id, size, color, quantity}` keyed by `cartLineId()`; variant helpers (`isValidVariant`, `variantLabel`, `imageFor`…) live in [src/lib/catalog.ts](src/lib/catalog.ts) and are shared by client and server.

**Catalog / shop** → collections (SEO landing pages `/shop/<slug>`) in [src/lib/collections.ts](src/lib/collections.ts) →
[src/app/(shop)/shop/[collection]/page.tsx](src/app/(shop)/shop/[collection]/page.tsx) + `shop/page.tsx` → [src/components/ShopView.tsx](src/components/ShopView.tsx)
(metadata, empty collection = noindex, JSON-LD, first 12 products from `getShopPage`) → `ShopFilters.tsx` + `ShopResults.tsx` (filtered/search results) → `InfiniteProductGrid.tsx` → `api/products`.
SEO copy on collection pages: 30 collections (category pages + style/tag pages such as wire-free-bras, nighties, pyjama-sets, bridal-nightwear, seamless-lingerie + `filter.group` pages: satin-nightwear, winter-night-suits, plus-size-lingerie = bands 40+ and XXL+, whose rules are in [src/lib/product-groups.ts](src/lib/product-groups.ts), written once for a product in hand and once for the database). `/shop` itself has the same kind of copy (`shopAll` in collections.ts, the page for "ladies undergarments / inner wear / garments"). Which page owns which search phrase: [seo/keyword-map.csv](seo/keyword-map.csv). FAQ entries with `roman: true` are Roman Urdu. Under the grid, [src/components/PriceList.tsx](src/components/PriceList.tsx) = a folded list of every piece with sizes and price, which is also how search engines reach products past the first 12. Product cards link to the plain `/product/<slug>`; `?color=` is added only once another colour is picked. Body/FAQ text may use `{from}` (lowest price) and `{sizes}` (`describeSizes()`), filled live by ShopView via `fillFacts()` from `getShopPage`'s `priceFrom`/`sizes`; a line whose value is missing is dropped. ShopView also appends "From Rs …" to the meta description, shows "N styles · from Rs …" under the H1, scoped "Popular collections" chips (non-empty only) and related guides (`guide.related`). The header Bras/Nightwear submenus and footer Shop column are hand-written lists; empty pages are hidden from both (`emptyLinks` from Storefront.tsx). Products link to their narrower pages ("Shop similar", `collectionsFor()`).
Query parsing/filters/sorts (category, tag, size, colour, sale, `price` band = `PRICE_RANGES`, `stock=in`): [src/lib/product-query.ts](src/lib/product-query.ts) (the colour filter also matches the shade names in `site.colorAliases`, e.g. Skin → Champagne/Beige/Nude). Search box (`q`): `searchWhere()` there splits the words: Urdu script is turned into English first (`URDU`), product-type words (bra/brazier/panty/nighty/shameez/pajama/night suit…, `TYPE_WORDS`) widen, other words narrow (colour, size like 34b/80b/xl, synonyms such as foam/net/fancy/silk/winter/gift in `ATTRIBUTE_WORDS`, or text), filler words ("ladies garments", "price", "pakistan", "ki", `FILLER`) are ignored; `api/products` retries with any-word matching (`looseSearch`) when nothing matches. Product page: `app/(shop)/product/[slug]/page.tsx` (pre-built for every published slug, data from `getProductPage`) →
[src/components/ProductPurchase.tsx](src/components/ProductPurchase.tsx) (gallery + colour/size pickers + buy box + `DeliveryEstimate.tsx` "delivered between …" line + sticky mobile bar). The colour/size choice (`useVariantPicker`, `ColorPicker`, `SizePicker`) lives in [src/components/VariantPicker.tsx](src/components/VariantPicker.tsx) and the photo gallery in `ProductGallery.tsx` (shows ONLY the chosen colour's photos, via `colorPhotos()`; a swipe/scroll-snap track with ‹ › buttons that wrap, an "N / total" counter, arrow keys and thumbnails, the controls appearing when that colour has 2+ photos; it remounts on a colour change; tapping the photo or the magnifier button opens `PhotoZoom.tsx`, and `PhotoMark` lies over the photo); both are shared with the product-card quick view ([src/components/QuickView.tsx](src/components/QuickView.tsx), a native `<dialog>` portalled to body, bottom sheet on phones, built from the card's own data). Bra sizes are stored as "34C" but shoppers never see that: they pick band then cup (`braGrid()` in catalog.ts), and every label (picker, filters, cart, checkout, order names, size calculator) goes through `sizeLabel()` / `variantLabel()` → "Band 34 · Cup C". Sold-out sizes/colours (`Product.soldOut`, worked out from the per-size stock by src/lib/inventory.ts) are crossed out with the `.slash` / `.slash-swatch` classes (globals.css) here and on `ProductCard.tsx`; `api/checkout` refuses them (`isVariantSoldOut`).
Reviews: `ReviewForm.tsx` → `api/products/[slug]/reviews` (`GET ?mine=1` = the signed-in shopper's own review, to prefill); trust signals in [src/lib/reviews.ts](src/lib/reviews.ts) (`verifiedReviewIds` = reviewer has a CONFIRMED/PAID/SHIPPED/DELIVERED order with that product → `VerifiedBadge.tsx`; `storeRating` = store-wide average) → product page + `StoreReviews.tsx` ("Loved by our customers" row on product pages) + homepage "In their words".
Sizing: [src/lib/size-charts.ts](src/lib/size-charts.ts) → `BraSizeCalculator.tsx`, `SizeCharts.tsx`, `SizeGuideDialog.tsx`, `app/(shop)/size-guide/page.tsx`.
Guides (articles, 16, one in Roman Urdu with `lang: "ur-Latn"`): [src/lib/guides.ts](src/lib/guides.ts) (sections: paragraphs, list, table, `prices` = live lowest price per collection, `items` = pictures with English/Urdu names from our own product photos) → `app/(shop)/guides/page.tsx`, `app/(shop)/guides/[slug]/page.tsx` (its "Shop the guide" links skip empty collections; "more guides" puts guides about the same collections first).
Product photos: real products (added in /admin/products, stored in the DB) use `public/products/rc/<slug>/<colour>-N.jpg` (1200×1500, 4:5) or uploads via the media library; the local-only sample catalog uses the `PHOTOS` map in [prisma/lingerie-catalog.js](prisma/lingerie-catalog.js) (photo per colour; first colour = main image) with placeholder Unsplash photos in `public/products/lingerie-photos/`. Gallery wrappers in ProductPurchase/QuickView carry `min-w-0` so a long thumbnail strip can't widen the page on phones. Homepage editorial photos in `public/editorial/` (`hero-*.jpg` = the 2400px hero slides); the homepage "Shop by category" row (centred, `Carousel centred`) uses one hand-picked photo of a real product per category (the `categories` list in `app/(shop)/page.tsx` → `public/home/category-<name>.jpg`, 800×1000 copies on pure white at one scale; made by `make-tiles.mjs` in the owner's `ruby-choice-backups\home-pictures`, next to the script for the satin picture; a new picture folder must also be added to `ALLOWED` in api/photo).

**Checkout** → [src/app/(secure)/checkout/page.tsx](src/app/(secure)/checkout/page.tsx) →
[src/components/CheckoutForm.tsx](src/components/CheckoutForm.tsx) *(~700 lines — the biggest file here; Shopify-style one page like Zero / J.: phone "Show order summary" bar, labels that sit inside the boxes (`Field`), mobile (WhatsApp) number first, postal code optional, no country box, delivery instructions behind a link, "Save my details on this device" (localStorage `rc-checkout-details`, filled in next time), discount code behind "Have a discount code?", total + button at the bottom)* →
[src/app/api/checkout/route.ts](src/app/api/checkout/route.ts) *(~330 lines, order creation + provider branch)* →
either `api/webhooks/stripe/route.ts` or `api/payments/payfast/return/route.ts` →
(stock: [src/lib/inventory.ts](src/lib/inventory.ts) — `takeStock` locks the product rows and takes each size; COD/bank strict at checkout, card/PayFast once paid; `changeOrderStatus()` in order-status.ts calls `returnStock` on cancel and `takeStock` on reopen) →
[src/app/(secure)/checkout/success/page.tsx](src/app/(secure)/checkout/success/page.tsx) + `ClearCartOnSuccess.tsx` + `PurchaseTracker.tsx`
(thank-you page: tick, "Thank you, <first name>!", order number; COD waiting → green "Confirm your order on WhatsApp" box (the RUBY CHOICE message with Confirm order / Cancel order buttons; without the WhatsApp keys it says the team will WhatsApp or call); Placed → Confirmed → Shipped → Delivered steps; contact, city, payment, estimated delivery, items, total to pay. No "Confirm on WhatsApp" link anywhere for customers since 2026-12-26: the automatic message or the email link only).
Checkout saves each line's SKU (`skuFor`) and, in `after()`, sends the order email + admin alert and, for COD, the WhatsApp confirmation request.
Payment helpers: [src/lib/payfast.ts](src/lib/payfast.ts), coupons in [src/lib/coupons.ts](src/lib/coupons.ts).
Discounts: [src/lib/pricing.ts](src/lib/pricing.ts) `priceDiscounts()` (best automatic discount + code; whichever saves more unless the
automatic one allows codes on top) — used by checkout and the `api/coupons` preview; the pure maths (`bestAuto`, `nextOffer`) is in
[src/lib/auto-discount-rules.ts](src/lib/auto-discount-rules.ts) (client-safe). The checkout form also sends the optional
delivery note, attribution (from `AttributionCapture.tsx`, localStorage `rc-attribution`, channel names in
[src/lib/attribution.ts](src/lib/attribution.ts)) and its draft token; checkout writes a `CREATED` OrderEvent, the paid webhooks a `PAYMENT` one.
**Abandoned checkouts** → `CheckoutForm` autosaves (debounced) to `api/checkout/draft` once an email/phone is typed (token in
localStorage `rc-checkout-draft`) → `/admin/checkouts` lists drafts untouched for 1h+ ([src/lib/checkout-drafts.ts](src/lib/checkout-drafts.ts))
with WhatsApp / email reminders (`api/admin/checkouts/[id]`, `sendCartReminderEmail` in email.ts) → the link
`/checkout/recover/[token]` (+ `RestoreCart.tsx`) restores the cart; the order marks the draft recovered.
**With no Stripe/PayFast keys set, checkout falls back to demo/COD mode.**

**Storefront mode** → [src/lib/settings.ts](src/lib/settings.ts) reads the StoreSettings singleton (`getStorefrontSettings()` =
cached, tag `settings`); [src/components/Storefront.tsx](src/components/Storefront.tsx) shows
[src/components/CoverPage.tsx](src/components/CoverPage.tsx) + `LaunchCountdown.tsx` instead of the store when mode ≠ LIVE
(not on the `(auth)` pages). Owner/staff preview the closed store through Next **Draft Mode**: [src/lib/preview.ts](src/lib/preview.ts)
`syncStaffPreview(role)` turns the `__prerender_bypass` cookie on only for ADMIN/STAFF while closed — called by `api/auth/login`,
`api/auth/logout`, `api/admin/settings` and `api/preview?to=/` (admin "View store" link); Storefront then checks the user and shows
the wine "Storefront hidden" banner. The cookie value changes with every deploy, so `OwnerPreviewHandoff.tsx` (inside CoverPage)
sends a signed-in owner/staff member who lands on the cover through `api/preview` and back (15s loop guard → "Try again").
After a save, `SettingsForm` POSTs `api/admin/settings` 6s later to expire the settings tag again (a page rebuilt during the
switch could otherwise keep the old mode cached for up to an hour). At launch time `LaunchCountdown` POSTs `api/store/launch-check` (once per launch time) to expire
the cached cover, then reloads. While closed, shop pages are noindex and `sitemap.ts`/`feed/products.xml` are empty except `/`.

**Ad pixels & tracking** → IDs saved on admin → Marketing (`api/admin/marketing/pixels`) → [src/components/TrackingPixels.tsx](src/components/TrackingPixels.tsx)
(Meta / GA4 / TikTok base code via `next/script`; mounted after load by `PixelLoader.tsx` inside `NotForStaff`, so not for signed-in
owner/staff; CSP hosts in [src/lib/csp.ts](src/lib/csp.ts) `PIXEL_HOSTS`, used by both CSPs) + `PixelRouteEvents.tsx` (SPA page views).
Google Merchant / Meta catalogue feed: [src/app/feed/products.xml/route.ts](src/app/feed/products.xml/route.ts) (one item per colour × size,
`item_group_id` = product; empty while closed; `FEED_EXCLUDE` keeps the two briefs whose photos show another brand's logo out) → https://rubychoice.com/feed/products.xml. Shop events: [src/lib/track.ts](src/lib/track.ts) — ViewContent
(ProductPurchase), AddToCart (CartProvider), InitiateCheckout (CheckoutForm), Purchase (success page, once per order).
The privacy page lists whichever pixels are on.

**Admin (Shopify-style back office)** → access: [src/lib/staff.ts](src/lib/staff.ts) — owner (ADMIN) sees everything; STAFF
see only their areas (`orders, products, customers, analytics, marketing, discounts, reviews, inbox, finance`). Pages call
`requireArea(area)` (no access → `/admin?denied=1`), API routes `staffFor(area)` (→ 403); settings + staff are owner-only.
[src/app/admin/layout.tsx](src/app/admin/layout.tsx) is the back-office guard (`getBackOfficeUser`) and
wraps every page in [src/components/admin/AdminShell.tsx](src/components/admin/AdminShell.tsx) (sidebar + top bar + phone drawer;
badge counts come from the layout).
**The open admin page refreshes itself**: [src/components/admin/LiveRefresh.tsx](src/components/admin/LiveRefresh.tsx) (top bar, dot + "Updates by itself") asks
`api/admin/pulse` every ~5 s while the tab is visible; [src/lib/pulse.ts](src/lib/pulse.ts) `adminPulse()` = one code that changes with ANY database
write (Postgres per-table write counters + newest dates), so new features need no extra work. Different code → `router.refresh()` + window event
`STORE_CHANGED` (reloads the bell). It waits while someone clicks/types and while a text box has unsaved text; `data-live-hold` (product form) = hands off
from the first touch until the page is left. It also re-renders once a second on purpose: Next 16.2 / React sometimes doesn't show a finished
`router.refresh()` until something else updates. Rules that follow: an admin page must not write to the database every time it is rendered (endless refresh);
forms that copy saved data into state use [useFollow.ts](src/components/admin/useFollow.ts); admin files import `Link` from
[AdminLink.tsx](src/components/admin/AdminLink.tsx) (loads ahead only the link you point at; the normal one reloads every link on each refresh). Admin never gets the storefront header/footer/cart (those live in the `(shop)/(secure)/(auth)` group layouts only).
Pages under `src/app/admin/`: `page.tsx` (Home: to-do list + 30-day snapshot) · `orders` (tabs, search, payment filter,
pagination, CSV, search by code/SKU/tracking number) + `orders/[id]` (detail, fulfilment, WhatsApp panel, "Customer view") + `orders/[id]/invoice` (printable, with SKUs) + `orders/ship` (bulk tracking numbers) · `customers`
(segments, search, sort, CSV) + `customers/[email]` · `inventory` (stock, days left, waiting; per-size products link to their stock grid, older ones keep the inline `StockEditor` total) · `analytics`
(`?range=7|30|90|365`) · `marketing` (ad audiences CSV, UTM link builder, email campaign, pixels status) · `coupons`
(shown as "Discounts"; codes + automatic discounts) · `checkouts` (abandoned checkouts) · `staff` (owner only) · `reviews` ·
`messages` ("Inbox") · `products` (+`new`, `[id]/edit`) · `settings`. Order detail also has the timeline/comments
(`OrderTimeline.tsx`), tags (`OrderTags.tsx`; orders list filters by `?tag=`), customer note and "Came from".
Shared admin UI: [src/components/admin/ui.tsx](src/components/admin/ui.tsx) (PageHeader, Panel, Stat, Table, StatusBadge,
Pill (tone `soldout` = solid claret), ProductThumb (always the clean photo, no marks on it), StockMark (stock cell: solid
"Sold out · 0 in stock" / "Low" at ≤5 / "Sold out" + the colours that ran out / "N sizes at 0"; fed by `stockGaps()` in
lib/catalog.ts), SearchForm, Pagination, BarList). The Products "Sold out" tab (with count) and Inventory "Out of stock" list
every product with nothing left OR at least one colour fully sold out (`hasSoldOut()`); fully sold-out rows are tinted. Other admin components: `SalesChart.tsx` (column chart, hover/focus tooltip, table
view), `StockEditor.tsx`, `UtmBuilder.tsx`, `CampaignComposer.tsx`, `DeleteButton.tsx`, `PrintButton.tsx`,
`AdminDashboardView.tsx`, `WishlistPanel.tsx` (admin home: hearted products, most customers first; names only with the Customers area; owner/staff hearts never counted; `?wishlist=all`), `SortableList.tsx` (generic drag-to-reorder list: ⠿ handle, pointer events on the window so mouse + touch work, swaps past a neighbour's middle, scrolls near the edges, ↑/↓ keys), `ProductForm.tsx` (wrapper keeps the data it was opened with from the first touch, so a self-refresh can't change the `was` stock numbers it saves against; untouched = follows new data. Shopify-style two columns. Main: title + description · media (upload → `api/admin/media`, resized in the browser; one strip per colour) · pricing (price, cost = owner/finance only, on sale % / Rs off) · sizes, colours & stock (bra band + cup chips / clothing chips / one size; colours — reorder by dragging ⠿ (mouse or finger, ↑/↓ keys) in the Colours list or the Media panel, or "Show first", via `SortableList.tsx`; the saved order is the shop's colour order, first in-stock colour shows first, first colour's first photo = `Product.image`; stock table with separate Band and Cup columns, one column per colour → `variants`; `#stock` anchor; 0/empty cells are red, a colour at 0 gets "Sold out" pills in Media, Colours and the stock table, and a total of 0 shows "Sold out · 0 in stock" in the panel and the save bar — not on older one-total products until their sizes are entered) · more details (short line auto from the description if empty, fabric, features, care) · page link (slug). Side: status (Active/Draft, homepage) · organization (category, type, tags) · live list of pages it shows on via `collectionsFor`), `SettingsForm.tsx`, `CouponForm.tsx`, `OrderManager.tsx` (status + courier list + tracking number), `WhatsAppPanel.tsx`, `BulkShipForm.tsx`, `OrderStatusSelect.tsx`, `CouponActions.tsx`,
`DeleteProductButton.tsx`, `PixelSettingsForm.tsx`, `StaffManager.tsx`, `AutoDiscountForm.tsx`, `ReminderActions.tsx`,
`OrderTimeline.tsx`, `OrderTags.tsx`.
Admin data: [src/lib/admin-utils.ts](src/lib/admin-utils.ts) (WhatsApp links, CSV helpers, PKT date ranges, status styles) ·
[src/lib/admin-data.ts](src/lib/admin-data.ts) (orders filter, customers aggregation, inventory helpers) ·
[src/lib/admin-analytics.ts](src/lib/admin-analytics.ts) (sales KPIs + breakdowns; "sales" = all non-cancelled orders) ·
[src/lib/admin-dashboard.ts](src/lib/admin-dashboard.ts) (Home) · [src/lib/newsletter.ts](src/lib/newsletter.ts) (campaign
email + signed unsubscribe links, HMAC with AUTH_SECRET).
API: `api/admin/{products,orders,coupons,settings}/route.ts` (+ `[id]` variants) · `api/admin/export/[kind]` (CSV:
orders, customers, audience, subscribers, inventory) · `api/admin/marketing/email` (campaign / test send via Resend batch) ·
`api/admin/reviews/[id]` + `api/admin/messages/[id]` (DELETE) · public `api/newsletter/unsubscribe` (GET confirm, POST remove) ·
`api/admin/marketing/pixels` · `api/admin/staff` (+`[id]`) · `api/admin/auto-discounts` (+`[id]`) · `api/admin/checkouts/[id]`
(remind / delete) · `api/admin/orders/[id]/events` (comment) + `/tags`. The marketing page lists sent campaigns (EmailCampaign).

**Finance & partners** (area `finance`; settings owner-only) → engine [src/lib/finance.ts](src/lib/finance.ts) (`summarize` = every P&L/cash number for a
period; `partnerBalances` = month-by-month profit split + each partner's account; `cashOnHand`; `freezeMonthCosts`) · client-safe labels,
PKT month/day helpers and `splitCents` (exact largest-remainder split) in [src/lib/finance-shared.ts](src/lib/finance-shared.ts) ·
monthly report [src/lib/finance-report.ts](src/lib/finance-report.ts) (build → freeze snapshot → email with CSV) · cron jobs
[src/lib/finance-cron.ts](src/lib/finance-cron.ts) (monthly repeating expenses, last month's report) run by `api/cron/daily`
(Vercel Cron 03:00 UTC = 08:00 PKT, `vercel.json`; optional `CRON_SECRET`: without it the route only works 03:00–05:00 UTC and answers just `{ok:true}`, because anyone can call it), which also sends the morning summary.
Pages `src/app/admin/finance/`: `page.tsx` (overview, `?month=`) · `expenses` (add/edit/filter, `?edit=`) · `partners` (balances,
`?partner=` statement, money in/out, shares, email prefs) · `reports` + `reports/[month]` (printable; snapshot if sent) ·
`documents` · `settings` (profit method, opening cash, budgets, product cost prices). Components in `src/components/admin/finance/`.
API `api/admin/finance/{entries,capital,partners,documents}` (+`[id]`) · `files` (upload, magic-byte checked) + `files/[id]` (view, sandboxed) ·
`settings` · `costs` · `reports` (send/re-send) · `export?month=` (CSV).
**Activity & notifications** → [src/lib/activity.ts](src/lib/activity.ts) `recordActivity()` (call inside `after()`): saves an
ActivityEvent and, unless `quiet`, emails active partners whose preference for its group (`orders|money|store`) is on;
`recordOrderArrived` is called from `dispatchOrderEmails` (new order / paid online + low-stock alert); `sendDailySummary`.
Hooks live in the admin order/product/coupon/discount/staff/settings/campaign/review routes, public reviews and contact.
UI: `NotificationBell.tsx` in the AdminShell top bar (`api/admin/notifications`, loaded again whenever `LiveRefresh` sees a change) and `/admin/activity` (feed).

**Order confirmation, tracking & messages** (how Pakistani COD brands do it) →
every status change goes through [src/lib/order-status.ts](src/lib/order-status.ts) `changeOrderStatus()` (row lock, `onlyFrom` guard,
stock back/out, timeline, activity, then the matching email + WhatsApp). Callers: `api/admin/orders/[id]` (OrderManager), `api/admin/orders/bulk-ship`
(paste "order code + tracking number" lines from the courier's booking sheet: `/admin/orders/ship`, `BulkShipForm.tsx`), the customer's
`api/orders/respond` (Confirm / Cancel on the order page) and WhatsApp button taps.
WhatsApp Cloud API: [src/lib/whatsapp.ts](src/lib/whatsapp.ts) (template `order_confirmation` with Confirm/Cancel quick replies, one reminder by
`api/cron/daily`, `order_shipped` with a Track button; incoming taps, typed "yes"/"no"/"I confirm my order RC-…" from the order's own phone) ←
`api/webhooks/whatsapp` (GET verify token, POST HMAC-checked with the app secret). Keys optional (`whatsappConfigured()` in `whatsapp-config.ts`):
without them nothing is sent and staff use the wa.me links. Admin order page: `WhatsAppPanel.tsx` (messages + ticks, resend via
`api/admin/orders/[id]/whatsapp`). Setup + exact template texts: [docs/WHATSAPP_SETUP.md](docs/WHATSAPP_SETUP.md); status on admin Settings.
Customer's private order page `(secure)/order/[token]` (signed link from [src/lib/order-link.ts](src/lib/order-link.ts), HMAC with AUTH_SECRET; in every
email/WhatsApp and the account page): progress, Confirm/Cancel (`OrderActions.tsx`), courier + tracking number + "Track on …" link
([src/lib/couriers.ts](src/lib/couriers.ts): TCS, Leopards, PostEx, Trax/Sonic, M&P, BlueEx, Pakistan Post, Call Courier — deep links where the courier has one).

**Emails** → [src/lib/email.ts](src/lib/email.ts) (all customer templates: order received / confirmed / paid / shipped (courier + tracking number +
Track button) / tracking changed / delivered / cancelled — items with photos, totals, address, progress bar, "View your order" link —
reset password, back-in-stock, contact + order alerts; `sendEmail()` for internal mail with attachments; each sent order email adds an `EMAIL` timeline event). Resend; no key = no-op.
Partner emails (instant alerts, daily summary, monthly report) use `internalShell()` in activity.ts.

## Directory reference

**`src/lib/`** — `db.ts` (Prisma singleton) · `auth.ts` · `staff.ts` (back-office access) · `admin-dashboard.ts` / `admin-analytics.ts` / `admin-data.ts` / `admin-utils.ts` (back office) · `pulse.ts` ("has anything changed?" code for the self-refreshing admin) · `newsletter.ts` · `email.ts` · `payfast.ts` ·
`pricing.ts` + `auto-discount-rules.ts` (discounts) · `attribution.ts` · `checkout-drafts.ts` · `track.ts` (pixel events) ·
`coupons.ts` · `settings.ts` · `catalog-cache.ts` (cached shop/product data, tag `catalog`) · `csp.ts` (pixel hosts, private-page list, public CSP) · `preview.ts` (owner preview of the closed store) · `site.ts` (site URL/meta, `social` profile URLs → footer icons + JSON-LD sameAs via `socialProfiles()`, shipping, `prepaidLabels()` = the online payment methods really switched on (from `NEXT_PUBLIC_ONLINE_PAYMENTS`, worked out in next.config.ts; pages may only mention these), categories, tags, size presets, colour palette `colorFamilies` + `colorAliases` for the shop colour filter) · `reviews.ts` (verified buyers, store rating) · `validation.ts` (all zod schemas) ·
`format.ts` (price/date formatting) · `http.ts` (fetch + response helpers; `issueMessage()` turns zod errors into plain words, field names in `FIELD_NAMES`) · `catalog.ts` (variant helpers) · `inventory.ts` (per-size stock: take/return/save, server only) · `collections.ts` (+ `collectionsFor()` = pages a product shows on) · `product-query.ts` · `product-groups.ts` (fabric/season/size pages) · `size-charts.ts` · `guides.ts` ·
`sku.ts` (SKU codes) · `couriers.ts` (client-safe courier list + tracking links) · `order-link.ts` · `order-status.ts` · `whatsapp.ts` + `whatsapp-config.ts` ·
`rate-limit.ts` (in-memory limiter) · `finance.ts` / `finance-shared.ts` / `finance-report.ts` / `finance-cron.ts` / `activity.ts` (finance & notifications)

**`src/app/`** — `layout.tsx` (root: fonts, JSON-LD, client providers — no header/footer) · route groups `(shop)`, `(secure)`, `(auth)` (each has `layout.tsx` → `Storefront.tsx` and an `error.tsx` that re-uses `app/error.tsx`; see Request pipeline) ·
storefront in `(shop)/`: `page.tsx` (homepage, top to bottom: hero slider (`heroSlides` array at the top: four campaign photos with real text) → "Shop by category" one-row slider (`categories`; a category with nothing in stock is left out) → pyjama sets (`PictureRow`: picture on the right, cards on the left) → "The lingerie edit" (8 cards; becomes "Our best sellers" once 8 pieces have 3+ sales each) → "Evenings in satin" (`PictureRow`: the other nightwear; under 3 pieces = picture only) → "New arrivals" (8 newest of any kind) → sports bra banner (`sportsBanner`; hidden while no sports bra is in stock) → "Pretty in lace" (`PictureRow`, label "Fancy bras": lace, picture on the left) → leopard banner (`CardBanner` + `setBanner`: the leopard photo with that set's own product card on it from 768px; under 768px the owner's banner photo exactly as given, whole, with the words on its plain wall, and under it `SetFeature` (the set in the banner's own brown, always in `SET_BANNER_COLOR` = the colour she wears); hidden while the set is sold out) → "Gentle basics" (`PictureRow`: first bras for teens + camisoles/slips, picture on the right; pictures of the pieces only, never a model) → reviews (real ones only) → saved favourites + recently viewed (returning shoppers) → about + popular pages + FAQ. Pictures: `public/hero/<name>-desktop.jpg`/`-phone.jpg`, `public/editorial/` (`pyjama-nights`, `satin-set` + `satin-set-tall` for small laptops, `sports-desktop`/`-phone`, `wild-side-desktop` (made wider) / `wild-side-phone` (the owner's photo as given, 2064x1152), `lace-bras` and `first-layers`, each + `-wide` for tablets + `-tall` for small laptops). Which products: the rules in [src/lib/home-picks.ts](src/lib/home-picks.ts) (in stock only, no piece twice; new arrivals are taken out of the other rows; fancy bras = `FANCY_PICKS` plus any other bra or set tagged `lace`, shown only there; the leopard banner's set (`BANNER_SET`) shows only on the banner; first bras (tag `teen`) and camisoles show only in "Gentle basics", where a sold-out camisole stays last with "Notify me"; ticked "Show on the homepage" first, then a hand-picked order, then dearest; `KEPT_OFF_HOMEPAGE` = photos showing another brand's name, also explained in the admin product form). Spacing and heading size: `.home-section` / `.section-title` in globals.css, one scale for every section; sections with nothing to show hide themselves; the trust strip comes from `Footer.tsx` right below) · `shop` · `product/[slug]` · `cart` ·
`favourites` · `track` (order tracking) ·
content pages: `about`, `contact`, `faq`, `shipping`, `returns`, `privacy`, `terms`, `size-guide`, `guides` ·
`(secure)/`: `checkout` (+`recover/[token]`, `success`), `account` (+`wishlist`), `order/[token]` (customer's private order page) · `(auth)/`: `login`/`register`/`forgot`/`reset` ·
SEO: titles go through `seoTitle()` in site.ts (brand added only when the title stays ≤60 characters) · `sitemap.ts` (every non-empty collection + guide + product with its real photos; dates only where they are true), `robots.ts` (`/api/media/` stays allowed: photos uploaded in the admin), `returnPolicyJsonLd` in site.ts (exchange policy markup for the organisation and every offer), `seo/` folder (audit, keyword map, next steps), `manifest.ts`, `opengraph-image.tsx` (default share card), icons = the logo's "R", ivory on claret: `favicon.ico`, `icon.svg`, `apple-icon.png` in `src/app`, `icon-192.png`/`icon-512.png` in `public` (change all five together),
`feed/products.xml/route.ts` (Google Merchant / Meta catalogue feed)
(copy + keywords in `site.seo`; while the store is closed only `/` is indexable) · `not-found.tsx` (404 with the store header via `Storefront`) · `error.tsx` (root error boundary)
· `loading.tsx` skeletons for `favourites`, `(secure)/checkout`, and the admin. NEVER add one above a pre-built shop page (`(shop)/`, `shop`, `product`): the saved HTML then holds the skeleton in `<main>` and the real text only after the footer, so Bing and AI assistants see an empty page ·
the three heaviest admin pages (`admin`, `admin/products`, `admin/orders`) ·
`globals.css` (all custom CSS/theme: ivory/claret/champagne tokens, fonts — `font-logo` = Bodoni Moda for the RUBY CHOICE wordmark only, `font-serif` = the heading class, now Jost too (serif headings were too sharp; heading `<em>` accents are upright, colour only), `font-sans` = Jost (loaded in `app/layout.tsx`), square-cornered `.btn-*`, `.eyebrow`, `.ornament`, `.link-caps`) · `admin/not-found.tsx` for 404s inside admin

**`src/app/api/`** — `products` (+`[slug]`, `[slug]/reviews`, `[slug]/notify`, `by-ids`) ·
`orders` (+`track`, `respond`) · `checkout` (+`draft`) · `coupons` · `cart` (POST: today's stock and price for the lines in a bag) · `discounts` (active automatic discounts) · `wishlist` (POST: saves a copy of one device's whole hearts list) · `newsletter` (+`unsubscribe`) · `contact` ·
`auth/*` · `admin/*` (incl. `admin/media` = product photo upload) · `media/[file]` (public product photos, immutable cache) · `cron/daily` · `webhooks/stripe` · `webhooks/whatsapp` · `payments/payfast/return` ·
`preview` (owner preview on/off, then redirect) · `store/launch-check` (opens the cached store when the countdown ends)

**`src/components/`** — storefront tracking/discounts: `TrackingPixels.tsx`, `PixelRouteEvents.tsx`, `AttributionCapture.tsx`, `PurchaseTracker.tsx`, `CartSavings.tsx`, `RestoreCart.tsx` · `PixelLoader.tsx` · `Storefront.tsx` (store chrome / cover / preview banner, server) · `OwnerPreviewHandoff.tsx` · `SessionProvider.tsx` (`useSession`, `NotForStaff`) · `DeliveryEstimate.tsx` · `ShopResults.tsx` ·
`WelcomeOffer.tsx` (first-visit 10%-off email card after 20s; not on checkout/cart/account; "no thanks" = 14 days; mounted in Storefront inside `NotForStaff`) · `Header.tsx` (black notice that scrolls away with the page + the sticky navigation bar; account/Admin links from `useSession()`; `emptyLinks` hides empty collections from the menu. The bar slides up on scroll down and comes back on scroll up or Tab, and stays while the menu or search box is open. Looks: clear glass at the top of a page with a `[data-hero]` (the homepage slider runs behind it; light text when the slide's `data-tone` is cream), frosted further down the slider, nearly solid elsewhere. Its height is `--nav-h` in globals.css; `--nav-gap` is 0 while it is away (`<html data-nav-away>`), and sticky columns use `.below-nav` so they never sit under it) · `Footer.tsx` (starts with `PromiseStrip.tsx`, the light 4-point trust strip — COD, nationwide delivery, exchange, free delivery — on every page) · `SearchBar.tsx` (249) ·
`ProductCard.tsx` (photo that fades to the same colour's 2nd photo on hover via `hoverPhoto()`, never another colour's, colour swatches, sizes on the card via `SizeChips` from `VariantPicker.tsx` (bras: band row + cup row, a single cup/band is preselected and only named), "Add to bag" always adds to the bag and never opens a window: with no size chosen the card asks, and the next size tapped is added; sold out = `SoldOutTag.tsx` ribbon on the photo + "Notify me" link to the product page; plus an eye "Quick view" button. Every card has the same lines, so cards in a row line up with no empty gaps: one-line name cut with "…", a single colour shown as a dot + its name, one size shown as a "Free Size"/"M" tag, sold-out sizes crossed out. Pieces left are never shown on cards, only on the product page and quick view) · `SoldOutTag.tsx` ("Sold out" on photos: ribbon on cards, label on the product page and quick view gallery, also when only the chosen colour is out) · `QuickView.tsx` · `VariantPicker.tsx` · `ProductGallery.tsx` · `PhotoZoom.tsx` (full-screen zoom viewer opened by tapping a gallery photo: pinch/double-tap/click/wheel zoom, drag, swipe; modal `<dialog>` portalled to body, works over the quick view; stops its `close`/key events bubbling to the quick view) · `PhotoMark.tsx` (tiled "RUBY CHOICE" marks over product photos for screenshots a page can notice and printing only, HIDDEN while browsing; CSS `.photo-mark` in globals.css; on cards, gallery, zoom, homepage category + signature tiles; photo FILES stay clean for Google Shopping) · `ContentGuard.tsx` (storefront only, mounted in Storefront; photos on the page ALWAYS look clean. Right-click / Android long-press on a photo lays an invisible `<img>` of the marked copy (`api/photo/[...path]`) over it just before the browser menu opens, so Save/Copy image gives the marked copy; if that is not possible the menu is blocked. Win+Shift+S / Cmd+Shift+3/4/5 (seen as Meta+Shift) add `photo-marks-on` to `<html>` for up to 6 s, and a three-finger touch (the screenshot swipe on many Android phones) until 2.5 s after the fingers lift. Also blocks dragging photos out and Ctrl/Cmd+S; `.protect-media` turns off the iPhone image menu. Screenshots with a phone's buttons and Print Screen cannot be detected) · [src/app/api/photo/[...path]/route.ts](src/app/api/photo/[...path]/route.ts) (the marked copy of `/products|editorial|hero|banners/...` or `/api/media/...`, made with sharp + `src/lib/photo-mark-tile.ts`, CDN-cached) · `ProductPurchase.tsx` · `ShopView.tsx` · `InfiniteProductGrid.tsx` · `ShopFilters.tsx` ·
`BraSizeCalculator.tsx` · `SizeCharts.tsx` · `SizeGuideDialog.tsx` ·
`SetFeature.tsx` (phones/small tablets: the piece from the leopard banner right under it, in the banner's brown: photo, name, price, the banner's colour + "Also in N more colours", band/cup or size buttons, Add to bag (asks for a size, never guesses) + Details) · `HeroSlider.tsx` (homepage full-width hero: autoplay 6.5s synced to the progress bars, pauses on hover/focus, swipe/drag, arrows, pause button; `heading` is the screen-reader-only H1; starts right under the black notice, its top `--nav-h` behind the navigation bar, so it must be first on the page; sends `hero-change` to the header on every slide. Phones (under 640px): a 110vw photo cropped from just above the head to under the bra, with the words, button and progress bars in a cream panel `--panel-h` tall under it, left-aligned so the WhatsApp button never covers them; from 640px the words and a cream progress pill sit on the photo) · `Campaign.tsx` (`CampaignPhoto` = `<picture>` with a wide photo from 640px up and a tall one on phones; `CampaignText` = eyebrow, two-line heading, sentence and button as real text over the plain wall of the photo, on the left, or above the model's head on phones (`panel`: the slider's phone panel under the photo instead, dark words whatever the tone); used by the slider and the sports banner. Shapes: slider 2400×1420 + 1080×2020 (the top 320 / 220 px are plain wall for the navigation bar), banner 2400×900 + 1080×1500; on phones the top third below that must stay empty for the words. The photos are made by build.py (banner) and taller.py (slider) in ruby-choice-backups\home-pictures\slider-2026-12-20, outside the repo, from the owner's D:\RUBY\SLIDER folder: it only extends plain wall and floor, plus the strip under the bra in leopard-phone) ·
`Carousel.tsx` · `ReviewForm.tsx` · `StarRating.tsx` · `StoreReviews.tsx` · `VerifiedBadge.tsx` ·
`FavouriteButton.tsx` / `FavouritesProvider.tsx` / `FavouritesSync.tsx` (sends the hearts to the store, in Storefront) / `FavouritesGrid.tsx` / `FavouritesReminder.tsx` ·
`RecentlyViewed.tsx` · `FreeShippingBar.tsx` · `CartNotices.tsx` (what the bag check changed) · `NewsletterForm.tsx` (sets localStorage `rc-newsletter-joined`) · `BackInStockForm.tsx` ·
`ContactForm.tsx` · `TrackOrderForm.tsx` · `OrderActions.tsx` (Confirm/Cancel + Copy tracking number on the order page) · `WhatsAppButton.tsx` ·
`PolicyLayout.tsx` · `Skeleton.tsx` (loading primitives shared by `loading.tsx`) ·
`ToastProvider.tsx` + `useToast()` (monochrome toast layer wrapped in `app/layout.tsx`)

**`scripts/`** — `generate-lingerie-art.mjs` (writes the flat-lay SVGs in `public/products/lingerie/` + `public/banners/hero-*.svg`, used by the local sample catalog) ·
`download-lingerie-photos.mjs` (fetches the placeholder Unsplash photos into `public/products/lingerie-photos/` + `public/editorial/`) ·
`indexnow.mjs` (submits every sitemap URL to Bing/Yandex via IndexNow; key file in `public/`)

## Environment variables

`DATABASE_URL` (pooled Neon URL, runtime) · `DIRECT_DATABASE_URL` (direct URL, for `db push`) ·
`AUTH_SECRET` · `NEXT_PUBLIC_SITE_URL` · `STRIPE_SECRET_KEY` · `STRIPE_WEBHOOK_SECRET` ·
`PAYFAST_MERCHANT_ID` · `PAYFAST_SECURED_KEY` · `PAYFAST_BASE_URL` ·
`RESEND_API_KEY` · `EMAIL_FROM` · `ORDER_ALERT_EMAIL` · WhatsApp (all optional): `WHATSAPP_TOKEN` · `WHATSAPP_PHONE_NUMBER_ID` ·
`WHATSAPP_APP_SECRET` · `WHATSAPP_VERIFY_TOKEN` · `WHATSAPP_TEMPLATE_CONFIRM|SHIPPED|LANGUAGE` · `WHATSAPP_API_VERSION` · `WHATSAPP_API_URL` (tests only) · `SEED_ADMIN_EMAIL` · `SEED_ADMIN_PASSWORD` · `CRON_SECRET` (optional; Vercel sends it to `api/cron/daily`)

⚠️ [.env.example](.env.example) lists every variable — Neon (pooled + direct
URLs), Stripe, PayFast, Resend, and seed admin credentials — so trust it
and `.env`, not earlier notes about SQLite.

## Don't read these

- `node_modules/`, `.next/`, `public/products/` — no answers in there
- `Ruby-Choice-Report.html` (375 lines) — a generated one-off report, not app code
