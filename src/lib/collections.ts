// Collection landing pages (/shop/<slug>). Each one targets a search phrase
// Pakistani shoppers use ("padded bra price in Pakistan", "nighty for
// women"…) with its own title, intro, long-form copy and FAQ — the visible
// text is what ranks. Keep app/sitemap.ts in sync automatically via this list.
import type { Category, TagSlug } from "./site";

export type CollectionFilter = {
  category?: Category;
  style?: string;
  tag?: TagSlug;
  sale?: boolean;
};

export type Collection = {
  slug: string;
  /** Short label for nav/chips. */
  label: string;
  /** <title> (brand is appended by the layout template). */
  title: string;
  h1: string;
  /** Meta description, ≤160 chars. */
  description: string;
  /** One or two sentences under the H1. */
  intro: string;
  /** Long-form copy shown below the grid. */
  body: string[];
  faqs: { q: string; a: string }[];
  filter: CollectionFilter;
  image: string;
};

// Collection tile photos (placeholder Unsplash photos, see
// scripts/download-lingerie-photos.mjs).
const categoryPhotos = {
  bras: "bra-blue-lace-hanger",
  panties: "briefs-pastel",
  sets: "cami-set-black-satin",
  nightwear: "satin-pj-ivory",
  shapewear: "brief-nude-lace",
  camisoles: "camisoles-stack",
  bridal: "bridal-robe",
} as const;
const art = (name: keyof typeof categoryPhotos) => `/products/lingerie-photos/${categoryPhotos[name]}.jpg`;

export const collections: Collection[] = [
  {
    slug: "bras",
    label: "Bras",
    title: "Bras Online in Pakistan — Padded, Non-Padded & Push-Up",
    h1: "Bras",
    description:
      "Shop bras online in Pakistan: padded, non-padded, push-up, cotton, T-shirt and sports bras in sizes 30A–44DD. Discreet delivery, Cash on Delivery.",
    intro:
      "Everyday T-shirt bras, push-ups, bralettes and sports bras in sizes 30A to 44DD, with a size guide on every product.",
    body: [
      "Finding a bra that fits shouldn't mean guessing in a crowded bazaar. Every Ruby Choice bra lists its band and cup sizes, fabric, padding and wire type, so you know exactly what you're getting before you order.",
      "Choose padded bras for a smooth shape under fitted kameez and T-shirts, non-padded cotton bras for all-day breathability in Pakistani summers, or push-up bras for weddings and events. Not sure of your size? Use our bra size calculator. It takes two measurements and about a minute.",
      "Every order is packed in a plain, unbranded parcel and can be paid for in cash on delivery anywhere in Pakistan. If the size isn't right, exchange it within 7 days.",
    ],
    faqs: [
      { q: "What bra sizes do you stock?", a: "Band sizes 30 to 44 and cups A to DD. Each product page shows exactly which sizes are available." },
      { q: "What is the price of a bra in Pakistan at Ruby Choice?", a: "Most of our bras cost between Rs 1,000 and Rs 2,500, with value packs that bring the price per bra down further." },
    ],
    filter: { category: "Bras" },
    image: art("bras"),
  },
  {
    slug: "padded-bras",
    label: "Padded bras",
    title: "Padded Bras in Pakistan — Smooth, Seamless Shape",
    h1: "Padded bras",
    description:
      "Padded bras for a smooth, seamless look under any outfit. Lightly lined to push-up, sizes 30A–44DD, Cash on Delivery & discreet packaging in Pakistan.",
    intro: "Moulded and lightly lined cups that give a smooth, natural shape and stay invisible under fitted clothes.",
    body: [
      "A padded bra has foam or moulded cups that hold their shape on their own. They give a smooth silhouette under lawn, chiffon and fitted kurtas, and nothing shows through light colours.",
      "Light padding adds coverage without adding size. Push-up padding lifts and adds fullness for special occasions. Pick the level that suits you; every product lists its padding type.",
    ],
    faqs: [
      { q: "Do padded bras make you look bigger?", a: "Lightly padded bras mostly add smoothness and coverage. Push-up bras are the ones designed to add visible lift and fullness." },
      { q: "Are padded bras comfortable in summer?", a: "Choose breathable spacer-foam cups or a cotton-lined style for hot weather, and keep non-padded cotton bras for the hottest days." },
    ],
    filter: { category: "Bras", tag: "padded" },
    image: art("bras"),
  },
  {
    slug: "non-padded-bras",
    label: "Non-padded bras",
    title: "Non-Padded Bras in Pakistan — Breathable Everyday Comfort",
    h1: "Non-padded bras",
    description:
      "Non-padded bras in soft cotton and lace: breathable, light and comfortable for Pakistani summers. Sizes 30A–44DD, discreet delivery, Cash on Delivery.",
    intro: "Unlined, breathable bras in soft cotton and lace. Light enough for summer and for wearing all day.",
    body: [
      "Non-padded bras have no foam lining, so they're the lightest and most breathable option for long, hot days. Many women in Pakistan prefer them for daily wear at home, at work and while sleeping.",
      "Seamed cups give natural shape and real support, especially in fuller cup sizes, without adding any bulk.",
    ],
    faqs: [
      { q: "Is a non-padded bra better for daily use?", a: "For many women, yes. Unlined cotton bras breathe better in heat and are comfortable for long hours." },
    ],
    filter: { category: "Bras", tag: "non-padded" },
    image: art("bras"),
  },
  {
    slug: "push-up-bras",
    label: "Push-up bras",
    title: "Push-Up Bras in Pakistan — Lift for Every Occasion",
    h1: "Push-up bras",
    description:
      "Push-up bras that lift and shape for weddings, parties and events. Graduated padding, sizes 32A–40D, discreet packaging & Cash on Delivery in Pakistan.",
    intro: "Graduated padding that lifts and adds fullness, for weddings, parties and dressing up.",
    body: [
      "Push-up bras use thicker padding at the base of the cup to lift the bust and create a fuller neckline, a favourite under formal and bridal outfits.",
      "Pair one with a matching panty from our sets for a complete look, and check the size guide. A push-up should sit snugly with the centre gore flat against your body.",
    ],
    faqs: [
      { q: "Can I wear a push-up bra every day?", a: "You can, but most women keep push-ups for occasions and wear lighter T-shirt or cotton bras day to day." },
    ],
    filter: { category: "Bras", style: "Push-Up Bra" },
    image: art("bras"),
  },
  {
    slug: "cotton-bras",
    label: "Cotton bras",
    title: "Cotton Bras in Pakistan — Soft, Breathable, Everyday",
    h1: "Cotton bras",
    description:
      "Soft cotton bras made for Pakistani weather: breathable, skin-friendly and comfortable all day. Padded & non-padded, sizes 30A–44DD, Cash on Delivery.",
    intro: "Soft, breathable cotton that's kind to sensitive skin and made for long, warm days.",
    body: [
      "Cotton is the most requested bra fabric in Pakistan, and for good reason. It absorbs sweat, lets skin breathe and stays soft wash after wash.",
      "Our cotton bras come in non-padded and lightly padded styles, in skin tones and everyday colours that won't show under light kameez.",
    ],
    faqs: [
      { q: "How do I keep cotton bras in shape?", a: "Hand wash in cool water, hook the clasps before washing and dry flat in the shade. Avoid wringing." },
    ],
    filter: { category: "Bras", tag: "cotton" },
    image: art("bras"),
  },
  {
    slug: "sports-bras",
    label: "Sports bras",
    title: "Sports Bras in Pakistan — Support for Gym, Yoga & Walks",
    h1: "Sports bras",
    description:
      "Sports bras with medium to high support for the gym, yoga, walking and running. Wire-free, sweat-wicking, sizes S–XXL. Cash on Delivery in Pakistan.",
    intro: "Wire-free support that moves with you, from yoga to brisk walks to the gym.",
    body: [
      "A good sports bra reduces bounce, prevents chafing and wicks sweat away. Look for a wide under-band and broad straps for higher-impact workouts.",
      "Our sports bras are wire-free, with removable pads and sweat-wicking fabric. They're comfortable enough to wear as everyday bras too.",
    ],
    faqs: [
      { q: "What size sports bra should I buy?", a: "Sports bras use S–XXL sizing. Check the size chart on the product page against your usual bra size." },
    ],
    filter: { category: "Bras", style: "Sports Bra" },
    image: art("bras"),
  },
  {
    slug: "panties",
    label: "Panties",
    title: "Panties for Women in Pakistan — Cotton, Lace & Value Packs",
    h1: "Panties",
    description:
      "Shop women's panties online in Pakistan: cotton briefs, bikinis, hipsters, high-waist and lace styles in S–4XL, plus money-saving value packs. Cash on Delivery.",
    intro: "Cotton briefs, bikinis, hipsters and high-waist styles in S to 4XL, plus value packs that save more.",
    body: [
      "Comfortable underwear starts with the right fabric and fit. Our panties have cotton gussets, soft elastic that doesn't dig in, and full-coverage cuts alongside lighter bikini and lace styles.",
      "Stock up with value packs and save on the price per piece. Every order arrives in plain, unbranded packaging.",
    ],
    faqs: [
      { q: "What panty size am I?", a: "Measure your hips at the widest point and compare with the size chart on each product. If you're between sizes, size up for comfort." },
      { q: "Can I exchange panties?", a: "For hygiene reasons panties can only be exchanged unopened, in their original sealed packaging, within 7 days." },
    ],
    filter: { category: "Panties" },
    image: art("panties"),
  },
  {
    slug: "bra-panty-sets",
    label: "Bra & panty sets",
    title: "Bra Panty Sets in Pakistan — Matching Lingerie Sets",
    h1: "Bra & panty sets",
    description:
      "Matching bra and panty sets in lace, satin and cotton. Bridal, everyday and gift sets in sizes 32A–40D, discreet packaging & Cash on Delivery in Pakistan.",
    intro: "Matching sets in lace, satin and cotton, for every day, for gifting and for your wedding trousseau.",
    body: [
      "A matching set is the easiest way to feel put-together. Choose your bra size and the panty comes in the matching size; the size guide shows how they pair.",
      "Sets make thoughtful gifts too. Every parcel is plain and unbranded, so it stays a surprise.",
    ],
    faqs: [
      { q: "How do sizes work for sets?", a: "You choose the bra size; the panty is matched (e.g. 34B comes with a Medium). The size guide on each set shows the pairing." },
    ],
    filter: { category: "Bra & Panty Sets" },
    image: art("sets"),
  },
  {
    slug: "nightwear",
    label: "Nightwear",
    title: "Nightwear for Women in Pakistan — Nighties & Pyjama Sets",
    h1: "Nightwear",
    description:
      "Nighties, satin nightgowns, cotton pyjama sets and bridal nightwear for women in Pakistan. Sizes S–XXL, discreet packaging, Cash on Delivery nationwide.",
    intro: "Satin nighties, soft cotton pyjama sets and bridal gown sets, made to relax and sleep in.",
    body: [
      "Good nightwear is breathable, soft and easy to sleep in. Our cotton pyjama sets suit everyday nights, while satin nighties and gown sets are made for special occasions and the bridal trousseau.",
      "Sizes run from S to XXL with relaxed cuts. Check the size chart on each product for chest and length.",
    ],
    faqs: [
      { q: "Is satin or cotton nightwear better?", a: "Cotton breathes best for hot nights; satin feels smooth and looks elegant, which is why it's popular for bridal nightwear." },
    ],
    filter: { category: "Nightwear" },
    image: art("nightwear"),
  },
  {
    slug: "shapewear",
    label: "Shapewear",
    title: "Shapewear in Pakistan — Tummy Control & Body Shapers",
    h1: "Shapewear",
    description:
      "Tummy-control panties, body shapers and waist cinchers for a smooth silhouette under formal wear. Sizes S–4XL, Cash on Delivery & discreet delivery in Pakistan.",
    intro: "Tummy-control panties, body shapers and waist cinchers for a smooth line under formal wear.",
    body: [
      "Shapewear smooths and supports under fitted outfits, sarees and formal dresses. Choose high-waist panties for tummy control, or a full body shaper for an all-over smooth line.",
      "Pick your usual size. Shapewear should feel firm but never painful, and you should be able to breathe and sit comfortably.",
    ],
    faqs: [
      { q: "Should I size down in shapewear?", a: "No. Wear your true size. Sizing down doesn't add shaping; it only adds discomfort and rolling at the edges." },
    ],
    filter: { category: "Shapewear" },
    image: art("shapewear"),
  },
  {
    slug: "camisoles-slips",
    label: "Camisoles & slips",
    title: "Camisoles & Slips for Women in Pakistan",
    h1: "Camisoles & slips",
    description:
      "Cotton and satin camisoles and full slips to wear under sheer kurtas, lawn and chiffon. Sizes S–XXL, Cash on Delivery & discreet packaging in Pakistan.",
    intro: "Soft camisoles and full slips to wear under sheer lawn, chiffon and net.",
    body: [
      "A camisole or slip is a wardrobe essential in Pakistan, for wearing under sheer lawn shirts, net dupattas and chiffon outfits. Ours come in skin tones, black and white, so they work under almost anything.",
    ],
    faqs: [
      { q: "What colour slip should I wear under white lawn?", a: "Choose a slip close to your skin tone. It shows through less than white." },
    ],
    filter: { category: "Camisoles & Slips" },
    image: art("camisoles"),
  },
  {
    slug: "bridal-lingerie",
    label: "Bridal",
    title: "Bridal Lingerie in Pakistan — Trousseau Sets & Nighties",
    h1: "Bridal lingerie",
    description:
      "Bridal lingerie for your trousseau: lace bra sets, satin nighties and gown sets in ruby, maroon and ivory. Discreet packaging, Cash on Delivery in Pakistan.",
    intro: "Lace sets, satin nighties and gown sets for the bridal trousseau, in ruby, maroon and ivory.",
    body: [
      "Your trousseau deserves pieces that feel as special as the occasion. Our bridal edit brings together lace bra and panty sets, push-up bras for lehenga blouses, and satin nightgown sets.",
      "Order in good time before the wedding so there's room for a size exchange if needed. Every parcel is plain and unbranded.",
    ],
    faqs: [
      { q: "What should a bridal lingerie trousseau include?", a: "Most brides choose a few matching bra sets, a push-up or strapless bra for heavy blouses, two or three nighties or gown sets, and comfortable cotton basics." },
    ],
    filter: { tag: "bridal" },
    image: art("bridal"),
  },
  {
    slug: "plus-size-lingerie",
    label: "Plus size",
    title: "Plus Size Bras & Lingerie in Pakistan — Up to 44DD",
    h1: "Plus size lingerie",
    description:
      "Plus size bras up to 44DD, full-coverage panties up to 4XL and comfortable nightwear. Supportive, comfortable fits, Cash on Delivery & discreet delivery in Pakistan.",
    intro: "Supportive bras up to 44DD and full-coverage panties up to 4XL, designed for comfort and support.",
    body: [
      "Fuller busts need real support: wider bands, broader cushioned straps and full-coverage cups. Our plus size bras are built around those details rather than simply scaled up.",
      "Use the bra size calculator if you've been wearing the same size for years. Many women find a smaller band and a larger cup fit far better.",
    ],
    faqs: [
      { q: "What is the largest bra size you carry?", a: "Up to 44DD in selected styles. The size buttons on each product show what's available." },
    ],
    filter: { tag: "plus-size" },
    image: art("bras"),
  },
  {
    slug: "maternity-nursing-bras",
    label: "Maternity",
    title: "Maternity & Nursing Bras in Pakistan",
    h1: "Maternity & nursing bras",
    description:
      "Wire-free maternity and nursing bras with easy drop-down clips, soft cotton and stretch for changing sizes. Cash on Delivery & discreet packaging in Pakistan.",
    intro: "Wire-free, stretchy and soft, with easy one-hand clips for nursing.",
    body: [
      "During pregnancy your size can change more than once. Maternity bras use soft stretch fabric, extra hook rows and wire-free cups to stay comfortable as you change.",
      "Nursing bras add drop-down clips you can open with one hand. Buy them in the last weeks of pregnancy for the most accurate fit.",
    ],
    faqs: [
      { q: "When should I buy a nursing bra?", a: "Around 36 weeks of pregnancy is ideal. Your size will be close to what you'll wear while breastfeeding." },
    ],
    filter: { tag: "maternity" },
    image: art("bras"),
  },
  {
    slug: "sale",
    label: "Sale",
    title: "Lingerie Sale in Pakistan — Bras, Panties & Nightwear Deals",
    h1: "Sale",
    description:
      "Lingerie on sale: discounted bras, panties, sets and nightwear while stocks last. Discreet packaging and Cash on Delivery across Pakistan.",
    intro: "Reduced prices on bras, panties, sets and nightwear, while stocks last.",
    body: [
      "Sale prices apply while stock lasts. Popular sizes go first, so if you see your size, don't wait too long.",
    ],
    faqs: [],
    filter: { sale: true },
    image: art("sets"),
  },
];

export function getCollection(slug: string): Collection | undefined {
  return collections.find((c) => c.slug === slug);
}

/**
 * Collection pages a product appears on (same rules as the shop filters in
 * src/lib/product-query.ts) — shown in the admin product form.
 */
export function collectionsFor(p: { category: string; style: string; tags: readonly string[]; onSale: boolean }): Collection[] {
  return collections.filter(({ filter: f }) => {
    if (f.category && f.category !== p.category) return false;
    if (f.style && f.style !== p.style.trim()) return false;
    if (f.tag && !p.tags.includes(f.tag)) return false;
    if (f.sale && !p.onSale) return false;
    return true;
  });
}

/** The collection page that is just this category (for breadcrumbs/links). */
export function collectionForCategory(category: string): Collection | undefined {
  return collections.find(
    (c) => c.filter.category === category && !c.filter.tag && !c.filter.style && !c.filter.sale
  );
}
