// Central brand configuration — rename the brand or change policies in one place.
export const site = {
  name: "Ruby Choice",
  legalName: "Ruby Choice, Pakistan",
  tagline: "Lingerie that fits. Delivered across Pakistan.",
  description:
    "Ruby Choice is a Pakistani lingerie store for ladies' undergarments: bras, panties, nighties, pyjama sets and shapewear. Cash on Delivery nationwide and a 7-day size exchange.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // Search-engine copy. Titles stay under ~60 chars and descriptions under
  // ~160 so Google shows them in full. Keywords are the phrases Pakistani
  // shoppers actually type; they're woven into visible copy too (Google
  // ignores the keywords meta tag — the on-page text is what ranks).
  seo: {
    homeTitle: "Ruby Choice: Bras, Nighties & Undergarments in Pakistan",
    homeDescription:
      "Ladies undergarments online in Pakistan: bras, panties, nighties, night suits and body shapers. Cash on Delivery nationwide, 7-day size exchange.",
    // Only real, natural variants: misspellings and keyword stuffing are
    // ignored or penalised by Google (it already maps typos to these).
    keywords: [
      "Ruby Choice",
      "Ruby Choice lingerie",
      "rubychoice",
      "lingerie in Pakistan",
      "lingerie online shopping Pakistan",
      "ladies undergarments Pakistan",
      "undergarments for women",
      "bra online Pakistan",
      "bra price in Pakistan",
      "ladies bra",
      "brassiere",
      "padded bra Pakistan",
      "non padded bra",
      "push up bra Pakistan",
      "cotton bra Pakistan",
      "lace bra",
      "wire-free bra",
      "underwired bra",
      "T-shirt bra",
      "full coverage bra",
      "minimizer bra",
      "front open bra",
      "beginner bra",
      "training bra for girls",
      "bralette",
      "sports bra Pakistan",
      "plus size bra Pakistan",
      "panties for women Pakistan",
      "seamless panties",
      "period panty",
      "nighty for women Pakistan",
      "night dress for women",
      "nightwear for women Pakistan",
      "pyjama set for women",
      "night suit for ladies",
      "satin nightwear",
      "bridal nighty",
      "honeymoon nightwear",
      "bridal lingerie Pakistan",
      "shapewear Pakistan",
      "body shaper",
      "camisole for women",
      "bra size calculator",
      "cash on delivery lingerie",
    ],
    // Extra brand profiles for Google's Knowledge Graph. The social links
    // below are added automatically — only list other profiles here.
    sameAs: [] as string[],
  },
  // Brand social profiles (full URLs). Empty ones are hidden; filled ones show
  // as icons in the footer and link the site to the brand for Google.
  social: {
    instagram: "",
    facebook: "",
    tiktok: "",
    youtube: "",
  },
  currency: "pkr",
  freeShippingThresholdCents: 300_000, // Rs 3,000 (stored in paisa)
  shippingFlatCents: 25_000, // Rs 250 nationwide (TCS / Leopards)
  deliveryNote: "Delivered in 2–4 working days",
  exchangeDays: 7,
  // WhatsApp business number: digits only for wa.me links + a display form.
  whatsapp: { number: "923142746439", display: "+92 314 2746439" },
  // Shown to customers who choose bank transfer.
  // TODO before launch: replace with Ruby Choice's real account details.
  bank: {
    title: "Ruby Choice",
    bank: "Meezan Bank",
    iban: "PK00 MEZN 0000 0000 0000 0000",
  },
  // Top-level product categories (Product.category must be one of these).
  categories: [
    "Bras",
    "Panties",
    "Bra & Panty Sets",
    "Nightwear",
    "Shapewear",
    "Camisoles & Slips",
  ] as const,
  // Filterable attributes (Product.tags). Slugs are what's stored.
  tags: [
    { slug: "padded", label: "Padded" },
    { slug: "non-padded", label: "Non-padded" },
    { slug: "wire-free", label: "Wire-free" },
    { slug: "underwired", label: "Underwired" },
    { slug: "cotton", label: "Cotton" },
    { slug: "lace", label: "Lace" },
    { slug: "seamless", label: "Seamless" },
    { slug: "everyday", label: "Everyday" },
    { slug: "bridal", label: "Bridal" },
    { slug: "plus-size", label: "Plus size" },
    { slug: "maternity", label: "Maternity & nursing" },
    { slug: "teen", label: "First bra / teen" },
    { slug: "value-pack", label: "Value pack" },
  ] as const,
  // Size buttons in the admin product form. Bra sizes are band × cup ("34B").
  sizeChoices: {
    bands: ["28", "30", "32", "34", "36", "38", "40", "42", "44", "46"],
    cups: ["AA", "A", "B", "C", "D", "DD", "E", "F", "G"],
    clothing: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL", "Free Size"],
  },
  // Style names already used in the catalog, suggested per category in the
  // admin form. The Push-Up Bra and Sports Bra styles have their own pages.
  styleSuggestions: {
    Bras: ["T-Shirt Bra", "Push-Up Bra", "Full-Coverage Bra", "Bralette", "Sports Bra", "Minimiser Bra", "Nursing Bra", "Beginner Bra", "Front-Open Bra", "Strapless Bra"],
    Panties: ["Brief", "Bikini", "High-Waist Brief", "Hipster", "Boyshort", "Thong"],
    "Bra & Panty Sets": ["Lace Set", "Mesh Set", "Satin Set", "Cotton Set"],
    Nightwear: ["Nighty", "Pyjama Set", "Gown Set", "Robe"],
    Shapewear: ["High-Waist Shaper", "Body Shaper", "Waist Cincher"],
    "Camisoles & Slips": ["Camisole", "Slip"],
  } as Record<string, string[]>,
  // Size sets offered in the admin as one-click presets.
  sizePresets: {
    bra: ["30A", "32A", "32B", "34B", "34C", "36B", "36C", "36D", "38B", "38C", "38D", "40C", "40D", "42C", "42D", "44D", "44DD"],
    letter: ["S", "M", "L", "XL", "XXL"],
    letterPlus: ["M", "L", "XL", "XXL", "3XL", "4XL"],
  },
  // Colour palette used for swatches + the colour filter.
  colorFamilies: [
    { name: "Skin", hex: "#e8c4a8" },
    { name: "Mocha", hex: "#a87a5c" },
    { name: "Black", hex: "#1f1a1c" },
    { name: "White", hex: "#f7f4f1" },
    { name: "Blush", hex: "#f1bfc4" },
    { name: "Ruby", hex: "#9b1b30" },
    { name: "Maroon", hex: "#5e1224" },
    { name: "Navy", hex: "#22304f" },
    { name: "Lavender", hex: "#b9a7d6" },
    { name: "Teal", hex: "#1f6f72" },
    { name: "Peach", hex: "#f4b493" },
    { name: "Grey", hex: "#9a979b" },
    { name: "Blue", hex: "#2f4f9e" },
    { name: "Sky", hex: "#a9c1db" },
    { name: "Ivory", hex: "#efe7d6" },
    { name: "Red", hex: "#c8202f" },
    { name: "Pink", hex: "#e39ab3" },
    { name: "Purple", hex: "#5b2470" },
    { name: "Green", hex: "#6f8f3a" },
  ] as const,
  // Other colour names that the colour filter counts as that family
  // (e.g. a "Rose" bra shows up under Pink).
  colorAliases: {
    Skin: ["Champagne", "Beige", "Nude", "Cream", "Tan"],
    Mocha: ["Taupe", "Brown", "Caramel"],
    Pink: ["Rose", "Mauve", "Hot Pink"],
    Purple: ["Plum"],
    Lavender: ["Lilac"],
    Green: ["Olive", "Mint", "Sage"],
    Blue: ["Slate", "Turquoise"],
    Peach: ["Coral"],
    Ruby: ["Wine"],
  } as Record<string, string[]>,
  provinces: [
    "Punjab",
    "Sindh",
    "Khyber Pakhtunkhwa",
    "Balochistan",
    "Gilgit-Baltistan",
    "Azad Kashmir",
    "Islamabad Capital Territory",
  ] as const,
  orderStatuses: [
    "PENDING",
    "CONFIRMED",
    "PAID",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ] as const,
  paymentMethods: ["COD", "BANK", "CARD", "PAYFAST"] as const,
};

/**
 * A page's <title>. Google cuts titles at about 60 characters, so the brand is
 * added only when the whole title still fits: the words people search for come
 * first and are never cut off.
 */
export function seoTitle(title: string): { absolute: string } {
  const full = `${title} | ${site.name}`;
  return { absolute: full.length <= 60 ? full : title };
}

/** The exchange policy (app/(shop)/returns) as schema.org markup, for the organisation and every offer. */
export const returnPolicyJsonLd = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "PK",
  returnPolicyCountry: "PK",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: site.exchangeDays,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  refundType: "https://schema.org/ExchangeRefund",
} as const;

// Bank transfer is only offered once a real IBAN replaces the placeholder
// (all-zero account digits) — customers must never see fake details.
export function bankEnabled(): boolean {
  return !/^PK\d\d\s*\w{4}[\s0]*$/.test(site.bank.iban);
}

/**
 * The ways to pay in advance that checkout really offers right now, in words.
 * Empty = Cash on Delivery only. Every page that mentions online payment or
 * "free delivery when you prepay" asks this, so the shop never promises a
 * payment method that isn't switched on. NEXT_PUBLIC_ONLINE_PAYMENTS is worked
 * out from the gateway keys in next.config.ts at build time (the same test
 * checkout/page.tsx uses).
 */
export function prepaidLabels(): string[] {
  const online = (process.env.NEXT_PUBLIC_ONLINE_PAYMENTS ?? "").split(",");
  return [
    ...(online.includes("card") ? ["card"] : []),
    ...(online.includes("payfast") ? ["PayFast"] : []),
    ...(bankEnabled() ? ["bank transfer"] : []),
  ];
}

/** "card", "card or PayFast", "card, PayFast or bank transfer". */
export function listWords(words: string[], join = "or"): string {
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} ${join} ${words[words.length - 1]}`;
}

// Prepaid orders (bank transfer, card, PayFast) always ship free — the
// standard Pakistani e-commerce incentive to prepay, which also cuts COD
// refusal losses. COD pays the flat rate below the free-shipping threshold.
export function shippingCentsFor(
  paymentMethod: string,
  subtotalCents: number
): number {
  if (paymentMethod !== "COD") return 0;
  return subtotalCents >= site.freeShippingThresholdCents
    ? 0
    : site.shippingFlatCents;
}

export type Category = (typeof site.categories)[number];
export type SocialNetwork = keyof typeof site.social;

/** Social profiles that have a URL filled in, in display order. */
export function socialProfiles(): { network: SocialNetwork; url: string }[] {
  return (Object.entries(site.social) as [SocialNetwork, string][])
    .filter(([, url]) => url.trim() !== "")
    .map(([network, url]) => ({ network, url: url.trim() }));
}
export type TagSlug = (typeof site.tags)[number]["slug"];
export type OrderStatus = (typeof site.orderStatuses)[number];
export type PaymentMethod = (typeof site.paymentMethods)[number];
