// Collection landing pages (/shop/<slug>). Each one targets the phrases
// Pakistani shoppers search for ("padded bra price in Pakistan", "nighty for
// women", "night suit"…) with its own title, intro, long-form copy and FAQ:
// the visible text is what ranks. app/sitemap.ts, the shop chips and the
// admin all read this list; the header/footer menus link a hand-picked set.
//
// Copy must stay true for the real catalogue. Don't hard-code sizes or
// prices: body paragraphs and FAQ answers may use {from} (lowest price on
// the page) and {sizes} (sizes stocked on the page), filled in live by
// ShopView. A paragraph or answer whose placeholder can't be filled (empty
// page) is left out.
import { site, type Category, type TagSlug } from "./site";
import { formatPrice } from "./format";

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
  /** Meta description, ≤145 chars (ShopView may append the "from" price). */
  description: string;
  /** One or two sentences under the H1. */
  intro: string;
  /** H2 above the long-form copy. */
  bodyTitle: string;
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

const freeOver = formatPrice(site.freeShippingThresholdCents);
const DELIVERY = `Every order ships in a plain, unbranded parcel to Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar and every other city in Pakistan, usually in 2–4 working days. Pay in cash on delivery; delivery is free on orders over ${freeOver}.`;
const EXCHANGE = `If the size isn't right, you can exchange it within ${site.exchangeDays} days, as long as it's unworn with its tags and packaging.`;
const COD_FAQ = {
  q: "Can I pay cash on delivery?",
  a: `Yes. Cash on Delivery is available all over Pakistan, and every parcel is plain with no product name on the outside. Delivery is free on orders over ${freeOver}.`,
};

export const collections: Collection[] = [
  // ─── Bras ──────────────────────────────────────────────────────────────
  {
    slug: "bras",
    label: "Bras",
    title: "Bras Online in Pakistan — Padded, Non-Padded & Push-Up",
    h1: "Bras for women",
    description:
      "Buy bras online in Pakistan: padded, non-padded, wire-free, lace, cotton, T-shirt, sports and first bras. Discreet delivery, Cash on Delivery.",
    intro:
      "Everyday T-shirt and cotton bras, wire-free and underwired styles, lace bras, bralettes, sports bras and first bras for girls, with band and cup sizes on every product.",
    bodyTitle: "Buying bras online in Pakistan",
    body: [
      "Finding a bra that fits shouldn't mean guessing in a crowded bazaar. Every Ruby Choice bra lists its band and cup sizes, fabric, padding and wire type, so you know exactly what you're getting before you order.",
      "Choose a padded or T-shirt bra for a smooth shape under fitted kameez, a non-padded cotton bra to stay cool in Pakistani summers, a wire-free bra or bralette for comfort at home, and an underwired or push-up bra for more lift at weddings and events.",
      "Our bras come in {sizes}. The size buttons on each product show exactly what's in stock in each colour.",
      `${DELIVERY} ${EXCHANGE}`,
    ],
    faqs: [
      {
        q: "What is the price of a bra in Pakistan at Ruby Choice?",
        a: `Our bras start from {from}. Cotton and first bras are the most affordable; lace, push-up and sports bras cost a little more. Delivery is free on orders over ${freeOver}.`,
      },
      { q: "What bra sizes do you stock?", a: "We currently stock {sizes}. Each product page shows exactly which sizes are in stock in each colour." },
      {
        q: "How do I find my bra size?",
        a: "Measure snugly under your bust, then loosely around the fullest part, and enter both numbers in our bra size calculator. It takes about a minute.",
      },
      COD_FAQ,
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
      "Padded bras for a smooth shape under fitted kurtas and T-shirts: moulded, lightly padded and push-up cups. Discreet packaging, Cash on Delivery.",
    intro: "Moulded and lightly lined cups that give a smooth, natural shape and stay invisible under fitted clothes.",
    bodyTitle: "How to choose a padded bra",
    body: [
      "A padded bra has foam or moulded cups that hold their shape on their own. They give a smooth outline under lawn, chiffon and fitted kurtas, and nothing shows through light colours.",
      "Light padding adds coverage and smoothness without adding size. Push-up padding is thicker at the base of the cup to lift and add fullness for special occasions. Every product lists its padding type, and whether it has an underwire.",
      DELIVERY,
    ],
    faqs: [
      { q: "What is the price of a padded bra?", a: "Our padded bras start from {from}." },
      { q: "Do padded bras make you look bigger?", a: "Lightly padded bras mostly add smoothness and coverage. Push-up bras are the ones designed to add visible lift and fullness." },
      {
        q: "Are padded bras comfortable in summer?",
        a: "Thin moulded cups are light enough for most days. On the hottest days many women switch to a non-padded cotton bra.",
      },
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
      "Non-padded bras in soft cotton and lace: unlined, breathable and comfortable for Pakistani summers. Discreet delivery, Cash on Delivery.",
    intro: "Unlined, breathable bras in soft cotton and lace. Light enough for summer and for wearing all day.",
    bodyTitle: "Why choose a non-padded bra",
    body: [
      "Non-padded bras have no foam lining, so they're the lightest and most breathable option for long, hot days. Many women in Pakistan prefer them for daily wear at home, at work and while sleeping.",
      "Seamed and embroidered cups give a natural shape and real support, especially in fuller cup sizes, without adding any bulk.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is a non-padded bra better for daily use?", a: "For many women, yes. Unlined cotton bras breathe better in the heat and stay comfortable for long hours." },
      { q: "Will a non-padded bra show through clothes?", a: "Under thin or light fabric it can. Choose a colour close to your skin tone, or wear a camisole over it." },
      { q: "How much does a non-padded bra cost?", a: "Our non-padded bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "non-padded" },
    image: art("bras"),
  },
  {
    slug: "wire-free-bras",
    label: "Wire-free bras",
    title: "Wire-Free Bras in Pakistan — Non-Wired Comfort Bras",
    h1: "Wire-free bras",
    description:
      "Wire-free (non-wired) bras for all-day comfort: soft cotton, padded, minimiser and first bras with no underwire. Cash on Delivery in Pakistan.",
    intro: "No underwire, no digging in: soft-cup bras that stay comfortable from morning to night.",
    bodyTitle: "Comfort without the wire",
    body: [
      "A wire-free bra (also called a non-wired or wireless bra) supports you with its band, seams and fabric instead of a metal wire. That makes it the comfortable choice for long days, for relaxing at home and for teenage girls.",
      "Wide under-bands, side panels and moulded or seamed cups mean a good wire-free bra still gives shape, even in fuller cup sizes. Our wire-free range includes cotton, padded, minimiser and seamless styles in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Do wire-free bras give enough support?", a: "Yes, if the band fits snugly. The band does most of the supporting work in any bra; the wire mainly adds lift and separation." },
      { q: "Can I sleep in a wire-free bra?", a: "Yes. If you like wearing a bra at night, a soft wire-free or cotton bra is the most comfortable kind to sleep in." },
      { q: "How much does a wire-free bra cost?", a: "Our wire-free bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "wire-free" },
    image: art("bras"),
  },
  {
    slug: "underwired-bras",
    label: "Underwired bras",
    title: "Underwired Bras in Pakistan — Lift, Shape & Support",
    h1: "Underwired bras",
    description:
      "Underwired bras for lift, shape and support: lace, lined and push-up styles with a gentle wire. Discreet packaging, Cash on Delivery in Pakistan.",
    intro: "A thin, curved wire under each cup for extra lift, separation and a defined shape.",
    bodyTitle: "How an underwired bra should fit",
    body: [
      "An underwire is a thin, curved wire sewn into the bottom of each cup. It lifts and separates the bust, which gives a neat shape under fitted formal outfits and lehenga blouses.",
      "A correctly fitted underwire sits flat on your ribcage, all the way around the breast, and the centre of the bra lies flat against your chest. If the wire pokes or sits on breast tissue, try a bigger cup size.",
      DELIVERY,
    ],
    faqs: [
      { q: "Are underwired bras uncomfortable?", a: "They shouldn't be. A wire that digs in usually means the cup size is wrong. Check your size with our bra size calculator." },
      { q: "How much does an underwired bra cost?", a: "Our underwired bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "underwired" },
    image: art("bras"),
  },
  {
    slug: "push-up-bras",
    label: "Push-up bras",
    title: "Push-Up Bras in Pakistan — Lift for Every Occasion",
    h1: "Push-up bras",
    description:
      "Push-up bras that lift and shape for weddings, parties and events. Graduated moulded padding, discreet packaging, Cash on Delivery in Pakistan.",
    intro: "Graduated padding that lifts and adds fullness, for weddings, parties and dressing up.",
    bodyTitle: "Wearing a push-up bra",
    body: [
      "Push-up bras use thicker padding at the base of the cup to lift the bust and create a fuller neckline, a favourite under formal and bridal outfits.",
      "A push-up should sit snugly, with the centre flat against your body and no gap at the top of the cup. Check the size guide before you order.",
      DELIVERY,
    ],
    faqs: [
      { q: "Can I wear a push-up bra every day?", a: "You can, but most women keep push-ups for occasions and wear lighter T-shirt or cotton bras day to day." },
      { q: "What is the price of a push-up bra?", a: "Our push-up bras start from {from}." },
    ],
    filter: { category: "Bras", style: "Push-Up Bra" },
    image: art("bras"),
  },
  {
    slug: "t-shirt-bras",
    label: "T-shirt bras",
    title: "T-Shirt Bras in Pakistan — Smooth Everyday Bras",
    h1: "T-shirt bras",
    description:
      "T-shirt bras with smooth moulded cups that don't show under T-shirts, fitted kurtas and light lawn. Everyday padded bras, Cash on Delivery.",
    intro: "Smooth, seam-free cups that disappear under T-shirts, fitted kurtas and light lawn.",
    bodyTitle: "What makes a T-shirt bra",
    body: [
      "A T-shirt bra has smooth, moulded cups with no seams or lace, so no lines or texture show through close-fitting clothes. It's the everyday bra most women reach for first.",
      "Choose a colour close to your skin tone for white and pastel outfits, and black for dark clothes. Our T-shirt bras come in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "What colour bra won't show under a white shirt?", a: "A bra close to your skin tone, not white. White shows through light fabric more than a skin-tone bra." },
      { q: "How much does a T-shirt bra cost?", a: "Our T-shirt bras start from {from}." },
    ],
    filter: { category: "Bras", style: "T-Shirt Bra" },
    image: art("bras"),
  },
  {
    slug: "full-coverage-bras",
    label: "Full-coverage bras",
    title: "Full-Coverage Bras in Pakistan — Comfort & Support",
    h1: "Full-coverage bras",
    description:
      "Full-coverage bras that cover the whole bust: cotton, embroidered and lace, with wide straps for daily support. Cash on Delivery in Pakistan.",
    intro: "Cups that cover the whole bust, with wide straps and firm bands for all-day support.",
    bodyTitle: "Who full-coverage bras are for",
    body: [
      "A full-coverage bra's cups cover most of the breast, so nothing spills over the top or shows at the neckline. It's the most supportive cut for fuller busts and the one many women in Pakistan prefer for daily wear under kameez.",
      "Our full-coverage bras come in soft cotton, embroidered cotton and lace, in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is a full-coverage bra good for heavy breasts?", a: "Yes. Full cups, wider straps and a firm band spread the weight, which is more comfortable over a long day." },
      { q: "How much does a full-coverage bra cost?", a: "Our full-coverage bras start from {from}." },
    ],
    filter: { category: "Bras", style: "Full-Coverage Bra" },
    image: art("bras"),
  },
  {
    slug: "cotton-bras",
    label: "Cotton bras",
    title: "Cotton Bras in Pakistan — Soft, Breathable, Everyday",
    h1: "Cotton bras",
    description:
      "Soft cotton bras for Pakistani weather: breathable, skin-friendly and comfortable all day. Unlined and wire-free styles, Cash on Delivery.",
    intro: "Soft, breathable cotton that's kind to sensitive skin and made for long, warm days.",
    bodyTitle: "Why cotton bras are the summer favourite",
    body: [
      "Cotton is the most requested bra fabric in Pakistan, and for good reason. It absorbs sweat, lets skin breathe and stays soft wash after wash.",
      "Our cotton bras are unlined or soft-cup and most are wire-free, in skin tones and everyday colours that won't show under light kameez.",
      DELIVERY,
    ],
    faqs: [
      { q: "How do I keep cotton bras in shape?", a: "Hand wash in cool water, hook the clasps before washing and dry flat in the shade. Avoid wringing." },
      { q: "How much does a cotton bra cost?", a: "Our cotton bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "cotton" },
    image: art("bras"),
  },
  {
    slug: "lace-bras",
    label: "Lace bras",
    title: "Lace Bras in Pakistan — Floral & Geometric Lace",
    h1: "Lace bras",
    description:
      "Lace bras in Pakistan: floral lace, geometric lace and lace bralettes, lined and unlined, for every day and for brides. Cash on Delivery.",
    intro: "Floral and geometric lace, lined and unlined, pretty enough for a wedding and soft enough for every day.",
    bodyTitle: "Choosing a lace bra",
    body: [
      "Lace over a smooth lined cup gives you the look of lace with a clean shape under clothes. Unlined lace is lighter and more natural, and a lace bralette is the softest of all.",
      "Lace is delicate: hand wash it in cool water, fasten the hooks first and dry it flat. It will keep its shape and colour for much longer.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is a lace bra comfortable for everyday wear?", a: "Yes. Soft stretch lace with a lining is comfortable all day. Unlined lace is lighter still." },
      { q: "Will lace show through my kurta?", a: "Lace texture can show through very thin, fitted fabric. Wear a camisole on top, or keep lace for thicker fabrics and occasions." },
      { q: "How much does a lace bra cost?", a: "Our lace bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "lace" },
    image: art("bras"),
  },
  {
    slug: "bralettes",
    label: "Bralettes",
    title: "Bralettes in Pakistan — Soft Lace & Seamless Bralettes",
    h1: "Bralettes",
    description:
      "Bralettes in Pakistan: soft, wire-free lace and seamless stretch bralettes that pull on easily, for home, outings and sleep. Cash on Delivery.",
    intro: "Soft, wire-free bralettes in lace and seamless stretch. Pull them on and forget about them.",
    bodyTitle: "What is a bralette?",
    body: [
      "A bralette is a soft, unstructured bra with no underwire and usually no hooks or moulded cups. It gives light support and is one of the most comfortable things you can wear, at home, out and even to sleep.",
      "Bralettes use simple sizes instead of band and cup sizes. Ours come in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Do bralettes give support?", a: "Light support. They're ideal for smaller busts, lounging and sleeping. For more support, choose a full-coverage or underwired bra." },
      { q: "How much does a bralette cost?", a: "Our bralettes start from {from}." },
    ],
    filter: { category: "Bras", style: "Bralette" },
    image: art("bras"),
  },
  {
    slug: "sports-bras",
    label: "Sports bras",
    title: "Sports Bras in Pakistan — Support for Gym, Yoga & Walks",
    h1: "Sports bras",
    description:
      "Sports bras with firm support for the gym, yoga, walks and busy days. Wire-free, breathable, plus sizes too. Cash on Delivery in Pakistan.",
    intro: "Wire-free support that moves with you, from yoga to brisk walks to the gym.",
    bodyTitle: "Choosing a sports bra",
    body: [
      "A good sports bra reduces bounce, prevents chafing and lets sweat escape. Look for a wide, firm band and broad straps for higher-impact workouts.",
      "Our sports bras are wire-free, with breathable fabric and a firm band, and are comfortable enough to wear on busy everyday days too.",
      DELIVERY,
    ],
    faqs: [
      { q: "What size sports bra should I buy?", a: "Sports bras use letter sizes ({sizes}). Check the size chart on the product page against your usual bra size." },
      { q: "How much does a sports bra cost?", a: "Our sports bras start from {from}." },
    ],
    filter: { category: "Bras", style: "Sports Bra" },
    image: art("bras"),
  },
  {
    slug: "beginner-bras",
    label: "First bras",
    title: "First Bras for Girls in Pakistan — Beginner & Training Bras",
    h1: "First bras for girls",
    description:
      "Soft first bras for girls: beginner, training and crop bras in breathable cotton, wire-free and easy to wear to school. Cash on Delivery.",
    intro: "Soft, wire-free cotton bras for girls who are just starting to wear one, comfortable for school, play and sleep.",
    bodyTitle: "Buying a first bra",
    body: [
      "A first bra (also called a beginner or training bra) is soft, light and wire-free, with gentle elastic and full coverage. It gives a little coverage and confidence under school uniforms and light kameez.",
      "Pull-on crop bras in free size are the easiest choice while a girl is still growing. Banded styles come in {sizes}; use our bra size calculator if you're unsure.",
      "Orders arrive in a plain, unbranded parcel and can be paid in cash on delivery anywhere in Pakistan.",
    ],
    faqs: [
      {
        q: "When does a girl need her first bra?",
        a: "When she starts to develop or would like more coverage, often somewhere between 9 and 14 years old. Every girl is different, so let comfort lead.",
      },
      { q: "Which size should she get?", a: "A free-size crop bra fits most girls at first. For banded styles, measure under the bust and use our bra size calculator." },
      { q: "How much does a first bra cost?", a: "Our first bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "teen" },
    image: art("bras"),
  },
  {
    slug: "minimiser-bras",
    label: "Minimiser bras",
    title: "Minimiser Bras in Pakistan — Minimizer Bras for Fuller Busts",
    h1: "Minimiser bras",
    description:
      "Minimiser (minimizer) bras that spread and smooth a fuller bust so shirts and kurtas sit neatly. Full cups, wide straps. Cash on Delivery.",
    intro: "Full cups that spread and smooth a fuller bust, so buttons, darts and fitted kurtas sit neatly.",
    bodyTitle: "How a minimiser bra works",
    body: [
      "A minimiser bra (spelt minimizer in American English) has full, firm cups that spread the breast tissue evenly instead of lifting it forward. The bust looks smaller and smoother, and shirts stop gaping at the buttons.",
      "Wide, comfortable straps and a firm band take the weight, which makes a minimiser a good everyday bra for larger cup sizes. Ours come in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Does a minimiser bra really make the bust look smaller?", a: "It makes it look smaller and smoother by spreading it out rather than lifting it forward. The fit should still feel supportive, not tight." },
      { q: "How much does a minimiser bra cost?", a: "Our minimiser bras start from {from}." },
    ],
    filter: { category: "Bras", style: "Minimiser Bra" },
    image: art("bras"),
  },
  {
    slug: "front-open-bras",
    label: "Front-open bras",
    title: "Front-Open Bras in Pakistan — Easy Front-Fastening Bras",
    h1: "Front-open bras",
    description:
      "Front-open bras that fasten at the front, so there's no reaching behind your back. Ideal for older women and stiff shoulders. Cash on Delivery.",
    intro: "Bras that fasten at the front, so they're easy to put on and take off without reaching behind your back.",
    bodyTitle: "Why choose a front-open bra",
    body: [
      "A front-open bra fastens with buttons, hooks or a zip at the front instead of at the back. It's much easier for older women, anyone with stiff shoulders or arthritis, and after an injury.",
      "Our front-open bras are soft and comfortable for all-day wear, in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is a front-open bra good for elderly women?", a: "Yes. It's the easiest kind of bra to put on and take off, because nothing needs to be fastened behind the back." },
      { q: "How much does a front-open bra cost?", a: "Our front-open bras start from {from}." },
    ],
    filter: { category: "Bras", style: "Front-Open Bra" },
    image: art("bras"),
  },

  // ─── Other categories ─────────────────────────────────────────────────
  {
    slug: "panties",
    label: "Panties",
    title: "Panties for Women in Pakistan — Briefs, Seamless & Period Panties",
    h1: "Panties for women",
    description:
      "Shop women's panties online in Pakistan: everyday briefs, seamless no-show and high-waist styles and period panties. Cash on Delivery.",
    intro: "Everyday briefs, smooth seamless styles and period panties with a wide, layered gusset.",
    bodyTitle: "Comfortable everyday underwear",
    body: [
      "Comfortable underwear starts with the right fabric and fit. Our seamless briefs are cut in smooth, cool-touch stretch fabric with laser-cut edges that don't show under clothes, and our period panty has a wide, layered gusset for extra protection on heavy days.",
      "Panties come in {sizes}. Every order arrives in plain, unbranded packaging.",
      DELIVERY,
    ],
    faqs: [
      { q: "What panty size am I?", a: "Measure your hips at the widest point and compare with the size chart on each product. If you're between sizes, size up for comfort." },
      {
        q: "Can I exchange panties?",
        a: `For hygiene reasons panties can only be exchanged unopened, in their original sealed packaging, within ${site.exchangeDays} days.`,
      },
      { q: "How much do panties cost?", a: "Our panties start from {from}." },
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
      "Matching bra and panty sets for every day, gifting and the bridal trousseau. Discreet packaging and Cash on Delivery in Pakistan.",
    intro: "Matching sets for every day, for gifting and for your wedding trousseau.",
    bodyTitle: "Why buy a matching set",
    body: [
      "A matching set is the easiest way to feel put-together. Each set lists its bra size and the matching panty size on the product page.",
      "Sets make thoughtful gifts too. Every parcel is plain and unbranded, so it stays a surprise.",
    ],
    faqs: [
      { q: "How do sizes work for sets?", a: "You choose the bra size and the panty comes in the matching size. The product page shows how they pair." },
      { q: "How much does a bra and panty set cost?", a: "Our sets start from {from}." },
    ],
    filter: { category: "Bra & Panty Sets" },
    image: art("sets"),
  },
  {
    slug: "nightwear",
    label: "Nightwear",
    title: "Nightwear for Women in Pakistan — Nighties, Night Suits & Pyjamas",
    h1: "Nightwear for women",
    description:
      "Nighties, satin gown sets, night suits and pyjama sets for women in Pakistan, plus bridal nightwear. Discreet packaging, Cash on Delivery.",
    intro: "Satin nighties and robe sets, soft pyjama sets and night suits, and bridal nightwear for your trousseau.",
    bodyTitle: "Choosing nightwear",
    body: [
      "Good nightwear is soft, breathable and easy to sleep in. Cotton-blend pyjama sets and night suits suit everyday nights, while satin nighties and gown sets are made for special occasions and the bridal trousseau.",
      "Our nightwear comes in {sizes}, with relaxed cuts. Check the size chart on each product for chest and length.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is satin or cotton nightwear better?", a: "Cotton breathes best on hot nights; satin feels smooth and looks elegant, which is why it's popular for bridal nightwear." },
      { q: "What is the price of nightwear at Ruby Choice?", a: "Our nightwear starts from {from}. Three- and four-piece sets with a robe cost more." },
      COD_FAQ,
    ],
    filter: { category: "Nightwear" },
    image: art("nightwear"),
  },
  {
    slug: "nighties",
    label: "Nighties",
    title: "Nighty for Women in Pakistan — Satin Nighties & Gown Sets",
    h1: "Nighties & gown sets",
    description:
      "Satin nighties, long night dresses and nighty-and-robe gown sets for women in Pakistan, many lace-trimmed. Discreet delivery, Cash on Delivery.",
    intro: "Satin nighties, long night dresses and matching nighty-and-robe gown sets.",
    bodyTitle: "Nighty or gown set?",
    body: [
      "A nighty is a one-piece night dress, long or short. A gown set pairs the nighty with a matching robe, so you're covered when you answer the door or sit with family, and can slip the robe off to sleep.",
      "Most of our nighties are in smooth satin, several with lace trims, and some sets add a cami and shorts. Sizes: {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "What is a gown set?", a: "A nighty with a matching robe (gown) worn over it. Some sets also include a cami and shorts." },
      { q: "What is the price of a nighty in Pakistan?", a: "Our nighties and gown sets start from {from}. Three- and four-piece sets cost more because they include a robe, cami and shorts." },
      { q: "Is a satin nighty hot in summer?", a: "Satin feels cool against the skin but doesn't absorb sweat like cotton. For the hottest nights a cotton-blend pyjama set is cooler." },
    ],
    filter: { category: "Nightwear", style: "Gown Set" },
    image: art("bridal"),
  },
  {
    slug: "pyjama-sets",
    label: "Pyjama sets",
    title: "Pyjama Sets & Night Suits for Women in Pakistan",
    h1: "Pyjama sets & night suits",
    description:
      "Women's pyjama sets and night suits in Pakistan: soft jersey, piped satin pyjamas and cosy lounge sets. Discreet delivery, Cash on Delivery.",
    intro: "Satin shirt-and-trouser pyjamas, soft jersey night suits and cosy lounge sets for sleeping and relaxing at home.",
    bodyTitle: "Pyjamas for every season",
    body: [
      "In Pakistan a pyjama set, a night suit and a pajama suit all mean the same thing: a matching top and trousers to sleep and relax in.",
      "Soft cotton-blend jersey is the coolest choice for summer nights. Satin pyjamas feel smooth and look smart enough for guests and travel. Sizes: {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "What is the difference between a night suit and a pyjama set?", a: "There's no real difference: both are a matching top and trousers for sleeping. Lounge sets are similar, cut for relaxing at home." },
      { q: "Which pyjama fabric is best for summer?", a: "Cotton-blend jersey. It's soft and absorbs sweat. Satin is better for cooler nights and special occasions." },
      { q: "How much does a pyjama set cost?", a: "Our pyjama sets start from {from}." },
    ],
    filter: { category: "Nightwear", style: "Pyjama Set" },
    image: art("nightwear"),
  },
  {
    slug: "bridal-nightwear",
    label: "Bridal nightwear",
    title: "Bridal Nightwear in Pakistan — Bridal Nighty & Honeymoon Sets",
    h1: "Bridal nightwear",
    description:
      "Bridal nighties, satin robe sets and honeymoon nightwear for your trousseau, lace-trimmed in rich colours. Discreet packaging, Cash on Delivery.",
    intro: "Satin and lace nightwear sets for the wedding night, the honeymoon and your bridal trousseau.",
    bodyTitle: "Bridal nightwear for your trousseau",
    body: [
      "Most brides want nightwear for the first nights after the wedding and the honeymoon that feels special but is still comfortable to sleep in. Our bridal sets pair satin nighties, lace bralettes and camis with matching robes, so one set covers getting ready, relaxing and sleeping.",
      "Order three to four weeks before the wedding so there's time for a size exchange if you need one. Every parcel is plain and unbranded, so no one can tell what's inside.",
      DELIVERY,
    ],
    faqs: [
      { q: "How many nightwear sets does a bride need?", a: "Most brides pack two to four: a special set for the wedding night, one or two satin sets for the honeymoon and a comfortable pyjama set." },
      { q: "What is the price of bridal nightwear?", a: "Our bridal nightwear sets start from {from}." },
      { q: "When should I order bridal nightwear?", a: "Three to four weeks before the wedding, so there's time for an exchange if the size isn't right." },
    ],
    filter: { category: "Nightwear", tag: "bridal" },
    image: art("bridal"),
  },
  {
    slug: "shapewear",
    label: "Shapewear",
    title: "Shapewear in Pakistan — Body Shapers & Tummy Control",
    h1: "Shapewear",
    description:
      "Body shapers that smooth the tummy, waist and thighs under fitted outfits, lehengas and formal wear. Firm stretch fabric, Cash on Delivery.",
    intro: "Body shapers that smooth your tummy, waist and thighs for a clean line under fitted and formal outfits.",
    bodyTitle: "How to wear shapewear",
    body: [
      "Shapewear smooths and supports under fitted outfits, sarees, lehengas and formal dresses. A thigh-length body shaper smooths the tummy, waist and thighs in one piece and stops thighs rubbing in the heat.",
      "Pick your usual size ({sizes}). Shapewear should feel firm but never painful, and you should be able to breathe and sit comfortably.",
      DELIVERY,
    ],
    faqs: [
      { q: "Should I size down in shapewear?", a: "No. Wear your true size. Sizing down doesn't add shaping; it only adds discomfort and rolling at the edges." },
      { q: "How much does a body shaper cost?", a: "Our shapewear starts from {from}." },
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
      "Cotton camisoles and slips to wear under sheer kurtas, lawn and chiffon, in skin tones, black and white. Discreet packaging, Cash on Delivery.",
    intro: "Soft camisoles and slips to wear under sheer lawn, chiffon and net.",
    bodyTitle: "The camisole: a wardrobe essential",
    body: [
      "A camisole or slip is a wardrobe essential in Pakistan, for wearing under sheer lawn shirts, net and chiffon outfits. Ours come in skin tones, black and white, so they work under almost anything.",
      "Sizes: {sizes}. Choose your usual size; a camisole should skim the body without pulling.",
    ],
    faqs: [
      { q: "What colour slip should I wear under white lawn?", a: "Choose one close to your skin tone. It shows through less than white." },
      { q: "How much does a camisole cost?", a: "Our camisoles start from {from}." },
    ],
    filter: { category: "Camisoles & Slips" },
    image: art("camisoles"),
  },

  // ─── Across categories ─────────────────────────────────────────────────
  {
    slug: "bridal-lingerie",
    label: "Bridal",
    title: "Bridal Lingerie in Pakistan — Trousseau Bras & Nighties",
    h1: "Bridal lingerie",
    description:
      "Bridal lingerie for your trousseau: lace bras, satin nighties and robe sets in rich bridal colours. Discreet packaging, Cash on Delivery.",
    intro: "Lace bras, satin nighties and robe sets for the bridal trousseau.",
    bodyTitle: "Building a bridal trousseau",
    body: [
      "Your trousseau deserves pieces that feel as special as the occasion. Our bridal edit brings together lace bras for heavy wedding blouses and satin nightwear sets for the wedding night and honeymoon.",
      "Order in good time before the wedding so there's room for a size exchange if needed. Every parcel is plain and unbranded.",
      DELIVERY,
    ],
    faqs: [
      {
        q: "What should a bridal lingerie trousseau include?",
        a: "Most brides choose a few lace or matching bras, a push-up bra for heavy blouses, two or three nighties or gown sets, and comfortable cotton basics.",
      },
      { q: "What is the price of bridal lingerie?", a: "Our bridal pieces start from {from}." },
    ],
    filter: { tag: "bridal" },
    image: art("bridal"),
  },
  {
    slug: "seamless-lingerie",
    label: "Seamless",
    title: "Seamless Lingerie in Pakistan — No-Show Bras, Panties & Shapers",
    h1: "Seamless lingerie",
    description:
      "Seamless bras, no-show panties and body shapers with smooth edges that stay invisible under fitted clothes. Stretch fabric, Cash on Delivery.",
    intro: "Smooth, stretchy bras, briefs and shapers with no seams or elastic lines to show under fitted clothes.",
    bodyTitle: "Why go seamless",
    body: [
      "Seamless lingerie is knitted or bonded in one piece, with laser-cut edges instead of stitched elastic. Nothing digs in and no lines show under fitted kurtas, trousers and dresses.",
      "The fabric stretches to fit, so sizes are simple: {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Do seamless panties show lines?", a: "No. The edges are laser-cut rather than hemmed with elastic, so they lie flat against your skin." },
      { q: "How much does seamless lingerie cost?", a: "Our seamless pieces start from {from}." },
    ],
    filter: { tag: "seamless" },
    image: art("panties"),
  },
  {
    slug: "plus-size-lingerie",
    label: "Plus size",
    title: "Plus Size Bras & Lingerie in Pakistan",
    h1: "Plus size lingerie",
    description:
      "Plus size bras with wide straps, firm bands and full cups for real support, and comfortable larger-size lingerie. Cash on Delivery in Pakistan.",
    intro: "Supportive bras with wide straps, firm bands and full cups, designed for comfort in larger sizes.",
    bodyTitle: "Support for fuller figures",
    body: [
      "Fuller busts need real support: wider bands, broader straps and full-coverage cups. Our plus size styles are built around those details rather than simply scaled up.",
      "This page currently has {sizes}. Use the bra size calculator if you've been wearing the same size for years; many women find a smaller band and a larger cup fit far better.",
      DELIVERY,
    ],
    faqs: [
      { q: "What sizes do you have in plus size?", a: "This page currently has {sizes}. The size buttons on each product show what's in stock." },
      { q: "How much do plus size bras cost?", a: "Our plus size styles start from {from}." },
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
      "Wire-free maternity and nursing bras with easy drop-down clips, soft cotton and stretch for changing sizes. Cash on Delivery in Pakistan.",
    intro: "Wire-free, stretchy and soft, with easy one-hand clips for nursing.",
    bodyTitle: "Bras for pregnancy and nursing",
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
    bodyTitle: "About the sale",
    body: ["Sale prices apply while stock lasts. Popular sizes go first, so if you see your size, don't wait too long."],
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

// ─── Live facts in the copy ({from}, {sizes}) ──────────────────────────

const LETTERS = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"];

/** "bands 32–42 (cups B–D), S–XL and Free Size" from a page's size list. */
export function describeSizes(sizes: readonly string[]): string {
  const bands = new Set<number>();
  const cups = new Set<string>();
  const letters: number[] = [];
  const other: string[] = [];
  for (const s of sizes) {
    const bra = s.match(/^(\d{2})([A-Z]{1,2})$/);
    if (bra) {
      bands.add(Number(bra[1]));
      cups.add(bra[2]);
    } else if (LETTERS.includes(s)) letters.push(LETTERS.indexOf(s));
    else other.push(s);
  }
  const range = <T,>(xs: T[]) => (xs.length > 1 && xs[0] !== xs[xs.length - 1] ? `${xs[0]}–${xs[xs.length - 1]}` : `${xs[0]}`);
  const parts: string[] = [];
  if (bands.size) {
    const b = [...bands].sort((x, y) => x - y);
    const c = [...cups].sort((x, y) => x.length - y.length || x.localeCompare(y));
    parts.push(`${b.length > 1 ? "bands" : "band"} ${range(b)} (${c.length > 1 ? "cups" : "cup"} ${range(c)})`);
  }
  if (letters.length) parts.push(range([...new Set(letters)].sort((x, y) => x - y).map((i) => LETTERS[i])));
  parts.push(...[...new Set(other)].sort());
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : (parts[0] ?? "");
}

export type CollectionFacts = { from: string | null; sizes: string | null };

/** Fills {from}/{sizes}; null when a placeholder has no value (empty page). */
export function fillFacts(text: string, facts: CollectionFacts): string | null {
  let missing = false;
  const out = text.replace(/\{(from|sizes)\}/g, (_, key: "from" | "sizes") => {
    const v = facts[key];
    if (!v) missing = true;
    return v ?? "";
  });
  return missing ? null : out;
}
