// Collection landing pages (/shop/<slug>). Each one targets the phrases
// Pakistani shoppers really type (Google's suggestions for Pakistan, checked
// December 2026: "foam bra", "net bra", "fancy bra", "brazier", "night dress",
// "silk nighty", "shameez"…) with its own title, intro, long-form copy and
// FAQ: the visible text is what ranks. One page per meaning: a local word goes
// on the page it already belongs to ("foam bra" = padded bras), never on a
// second page with the same products. Which page owns which phrase is in
// seo/keyword-map.csv. app/sitemap.ts, the shop chips and the admin all read
// this list; the header/footer menus link a hand-picked set.
//
// Titles: the phrase first, no brand (seoTitle() adds it when there is room).
// FAQ entries with `roman: true` are Roman Urdu.
//
// Copy must stay true for the real catalogue. Don't hard-code sizes or
// prices: body paragraphs and FAQ answers may use {from} (lowest price on
// the page) and {sizes} (sizes stocked on the page), filled in live by
// ShopView. A paragraph or answer whose placeholder can't be filled (empty
// page) is left out.
import { site, type Category, type TagSlug } from "./site";
import { formatPrice } from "./format";
import { GROUPS, type GroupKey, type PageFacts } from "./product-groups";
import { parseStringList } from "./catalog";

export type CollectionFilter = {
  category?: Category;
  style?: string;
  tag?: TagSlug;
  sale?: boolean;
  /** Fabric, season or size pages: see product-groups.ts. */
  group?: GroupKey;
};

/** `roman`: the question and answer are in Roman Urdu. */
export type Faq = { q: string; a: string; roman?: boolean };

export type Collection = {
  slug: string;
  /** Short label for nav/chips. */
  label: string;
  /** <title> (seoTitle() appends the brand when it fits). */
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
  faqs: Faq[];
  filter: CollectionFilter;
};

const freeOver = formatPrice(site.freeShippingThresholdCents);
const DELIVERY = `We deliver to Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar and every other city in Pakistan, usually in 2–4 working days. Pay in cash on delivery; delivery is free on orders over ${freeOver}.`;
const EXCHANGE = `If the size isn't right, you can exchange it within ${site.exchangeDays} days, as long as it's unworn with its tags and packaging.`;
const COD_FAQ: Faq = {
  q: "Can I pay cash on delivery?",
  a: `Yes. Cash on Delivery is available all over Pakistan. Delivery is free on orders over ${freeOver}.`,
};

/**
 * The copy of /shop itself, the page for the widest words: "ladies
 * undergarments", "inner wear", "ladies garments". It says plainly what we
 * don't sell, so people looking for dresses aren't misled.
 */
export const shopAll: Pick<Collection, "title" | "h1" | "description" | "intro" | "bodyTitle" | "body" | "faqs"> = {
  title: "Ladies Undergarments Price in Pakistan",
  h1: "Ladies undergarments & inner wear",
  description:
    "Ladies undergarments and inner wear online in Pakistan, with prices: bras, panties, sets, nighties, night suits and shapers. Cash on Delivery.",
  intro: "Bras, panties, sets, nighties, night suits, shapewear and camisoles, with the price on every piece.",
  bodyTitle: "Buying ladies undergarments online in Pakistan",
  body: [
    "Undergarments, under garments, inner wear, innerwear, lingerie, ladies garments: shops in Pakistan use all of these words. On this page they mean one thing, the pieces you wear underneath your clothes and to sleep in. We don't sell dresses or shalwar kameez, only what goes under them.",
    "Every piece shows its price, fabric and sizes before you order, so there's no guessing at a counter and no bargaining. Start with the basics you wear every day: two or three bras that really fit, comfortable panties and a skin-tone camisole for sheer lawn. Then add nightwear, a shaper for formal outfits or something special for a wedding.",
    `${DELIVERY} ${EXCHANGE}`,
  ],
  faqs: [
    {
      q: "Are ladies garments and undergarments the same thing?",
      a: "Not quite. Ladies garments can mean any women's clothing. Undergarments, also called inner wear or innerwear, are the pieces worn underneath: bras, panties, camisoles and shapers. Ruby Choice sells undergarments and nightwear.",
    },
    {
      q: "What is the price of ladies undergarments in Pakistan?",
      a: "At Ruby Choice, pieces start from {from}. The price list on this page shows every product we sell with its price today.",
    },
    {
      q: "What are undergarments called in Urdu?",
      a: "The Urdu word is zer-jama (زیر جامہ). In shops most people simply say undergarments, inner wear or ladies inner.",
    },
    COD_FAQ,
    {
      q: "Ladies undergarments online kaise order karein?",
      a: "Apni pasand ka rang aur size chunein, Add to bag dabayein, phir naam, mobile number aur address likh kar order kar dein. Paise parcel milne par cash mein dene hote hain.",
      roman: true,
    },
  ],
};

export const collections: Collection[] = [
  // ─── Bras ──────────────────────────────────────────────────────────────
  {
    slug: "bras",
    label: "Bras",
    title: "Bra Price in Pakistan – Buy Bras Online",
    h1: "Bras for women",
    description:
      "Buy bras online in Pakistan: padded, cotton, net, sports and first bras in real band and cup sizes. Cash on Delivery, 7-day size exchange.",
    intro:
      "Everyday T-shirt and cotton bras, wire-free and underwired styles, lace bras, bralettes, sports bras and first bras for girls, with band and cup sizes on every product.",
    bodyTitle: "Buying bras online in Pakistan",
    body: [
      "Bra, brassiere, brazier: whatever word you use, finding one that fits shouldn't mean guessing in a crowded bazaar. Every Ruby Choice bra lists its band and cup sizes, fabric, padding and wire type, so you know exactly what you're getting before you order.",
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
      {
        q: "Is a brazier the same as a bra?",
        a: "Yes. Brazier and brazer are local spellings of brassiere, the full word for a bra. Shops use all of these names for the same thing.",
      },
      COD_FAQ,
      {
        q: "Pakistan mein bra ki price kitni hai?",
        a: "Hamari bra {from} se shuru hoti hai. Cotton aur beginner bra sab se sasti hain; lace, push-up aur sports bra thori mehngi hoti hain. Paise parcel milne par dene hote hain.",
        roman: true,
      },
    ],
    filter: { category: "Bras" },
  },
  {
    slug: "padded-bras",
    label: "Padded bras",
    title: "Padded & Foam Bra Price in Pakistan",
    h1: "Padded & foam bras",
    description:
      "Padded (foam) bras for a smooth shape under fitted kurtas and T-shirts: light, moulded and push-up cups. Cash on Delivery, 7-day size exchange.",
    intro: "Moulded and lightly lined cups that give a smooth, natural shape and stay invisible under fitted clothes.",
    bodyTitle: "How to choose a padded bra",
    body: [
      "A padded bra has foam or moulded cups that hold their shape on their own. They give a smooth outline under lawn, chiffon and fitted kurtas, and nothing shows through light colours.",
      "Light padding adds coverage and smoothness without adding size. Push-up padding is thicker at the base of the cup to lift and add fullness for special occasions. Every product lists its padding type, and whether it has an underwire.",
      DELIVERY,
    ],
    faqs: [
      { q: "What is the price of a padded bra?", a: "Our padded bras start from {from}." },
      {
        q: "What is a foam bra?",
        a: "Foam bra is the everyday name for a padded bra: the cups are lined with foam. In shops, single foam means light padding and double foam means thicker padding, like a push-up bra.",
      },
      { q: "Do padded bras make you look bigger?", a: "Lightly padded bras mostly add smoothness and coverage. Push-up bras are the ones designed to add visible lift and fullness." },
      {
        q: "Are padded bras comfortable in summer?",
        a: "Thin moulded cups are light enough for most days. On the hottest days many women switch to a non-padded cotton bra.",
      },
      {
        q: "Foam wali bra aur baghair foam wali bra mein kya farq hai?",
        a: "Foam wali bra kapron ke neeche smooth shape deti hai aur kuch nazar nahi aata. Baghair foam wali cotton bra halki aur hawadar hoti hai, is liye garmi mein zyada aaram deti hai.",
        roman: true,
      },
    ],
    filter: { category: "Bras", tag: "padded" },
  },
  {
    slug: "non-padded-bras",
    label: "Non-padded bras",
    title: "Non-Padded Bra Price in Pakistan",
    h1: "Non-padded bras",
    description:
      "Non-padded bras in soft cotton and lace: unlined, breathable and comfortable for Pakistani summers. Cash on Delivery, 7-day size exchange.",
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
  },
  {
    slug: "wire-free-bras",
    label: "Wire-free bras",
    title: "Wire-Free Bras in Pakistan – Non-Wired Comfort",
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
  },
  {
    slug: "underwired-bras",
    label: "Underwired bras",
    title: "Underwired Bras in Pakistan – Lift & Support",
    h1: "Underwired bras",
    description:
      "Underwired bras for lift, shape and support: lace, lined and push-up styles with a gentle wire. Cash on Delivery in Pakistan.",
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
  },
  {
    slug: "push-up-bras",
    label: "Push-up bras",
    title: "Push-Up Bra Price in Pakistan",
    h1: "Push-up bras",
    description:
      "Push-up bras that lift and shape for weddings, parties and events. Graduated moulded padding, Cash on Delivery in Pakistan.",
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
  },
  {
    slug: "t-shirt-bras",
    label: "T-shirt bras",
    title: "T-Shirt Bras in Pakistan – Smooth & Seam-Free",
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
  },
  {
    slug: "full-coverage-bras",
    label: "Full-coverage bras",
    title: "Full-Coverage Bras in Pakistan – Daily Support",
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
  },
  {
    slug: "cotton-bras",
    label: "Cotton bras",
    title: "Cotton Bra Price in Pakistan",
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
      {
        q: "Garmiyon ke liye kaunsi bra behtar hai?",
        a: "Garmi mein baghair foam wali cotton bra sab se behtar hai. Cotton paseena jazb karta hai aur hawa guzarne deta hai, is liye kharish aur daane kam hote hain.",
        roman: true,
      },
    ],
    filter: { category: "Bras", tag: "cotton" },
  },
  {
    slug: "lace-bras",
    label: "Fancy & lace bras",
    title: "Fancy & Net Bra Price in Pakistan – Lace Bras",
    h1: "Fancy lace & net bras",
    description:
      "Fancy bras in Pakistan: floral lace, sheer net-style lace and lace bralettes, lined and unlined, in lovely colours. Cash on Delivery.",
    intro: "Floral and geometric lace, lined and unlined, pretty enough for a wedding and soft enough for every day.",
    bodyTitle: "Choosing a fancy bra",
    body: [
      "In Pakistan a 'fancy bra' is usually a lace one, and a 'net bra' is sheer lace or mesh with little or no lining. This page has both kinds, plus lace bralettes with no wire.",
      "Lace over a smooth lined cup gives you the look of lace with a clean shape under clothes. Unlined lace is lighter and more natural, and a lace bralette is the softest of all.",
      "Lace is delicate: hand wash it in cool water, fasten the hooks first and dry it flat. It will keep its shape and colour for much longer.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is a lace bra comfortable for everyday wear?", a: "Yes. Soft stretch lace with a lining is comfortable all day. Unlined lace is lighter still." },
      { q: "Will lace show through my kurta?", a: "Lace texture can show through very thin, fitted fabric. Wear a camisole on top, or keep lace for thicker fabrics and occasions." },
      {
        q: "What is a net bra?",
        a: "A bra with sheer, see-through cups in lace or mesh and no foam. It's light and cool to wear. If you'd like the same look with more coverage, choose lace over a lined cup.",
      },
      { q: "What is the price of a fancy bra in Pakistan?", a: "Our fancy lace bras start from {from}." },
      {
        q: "Fancy bra roz pehen sakte hain?",
        a: "Ji haan, agar lace naram ho aur size sahi ho. Roz ke liye lined lace bra lein; baghair lining wali net bra halki hoti hai aur garmi mein achi rehti hai.",
        roman: true,
      },
    ],
    filter: { category: "Bras", tag: "lace" },
  },
  {
    slug: "bralettes",
    label: "Bralettes",
    title: "Bralettes in Pakistan – Soft, Pull-On & Wire-Free",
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
      {
        q: "What is a blouse bra?",
        a: "Shops use the name for a bra cut like a short top: wide straps, a deep band and no hooks, so it pulls on over your head. A bralette or a pull-on crop bra is the same idea.",
      },
      { q: "How much does a bralette cost?", a: "Our bralettes start from {from}." },
    ],
    filter: { category: "Bras", style: "Bralette" },
  },
  {
    slug: "sports-bras",
    label: "Sports bras",
    title: "Sports Bra Price in Pakistan",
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
      {
        q: "Which sports bra is best for a heavy bust?",
        a: "One with a wide, firm band, broad straps and a cross or racer back, in your true size. Most of the support comes from the band, so it should feel snug but still let you breathe deeply.",
      },
      { q: "How much does a sports bra cost?", a: "Our sports bras start from {from}." },
    ],
    filter: { category: "Bras", style: "Sports Bra" },
  },
  {
    slug: "beginner-bras",
    label: "First bras",
    title: "First Bra for Girls in Pakistan – Teen & Beginner",
    h1: "First bras for girls",
    description:
      "Soft first bras for girls: beginner, training and crop bras in breathable cotton, wire-free and easy to wear to school. Cash on Delivery.",
    intro: "Soft, wire-free cotton bras for girls who are just starting to wear one, comfortable for school, play and sleep.",
    bodyTitle: "Buying a first bra",
    body: [
      "A first bra (also called a beginner or training bra) is soft, light and wire-free, with gentle elastic and full coverage. It gives a little coverage and confidence under school uniforms and light kameez.",
      "Pull-on crop bras in free size are the easiest choice while a girl is still growing. Banded styles come in {sizes}; use our bra size calculator if you're unsure.",
      "You can pay in cash on delivery anywhere in Pakistan.",
    ],
    faqs: [
      {
        q: "When does a girl need her first bra?",
        a: "When she starts to develop or would like more coverage, often somewhere between 9 and 14 years old. Every girl is different, so let comfort lead.",
      },
      { q: "Which size should she get?", a: "A free-size crop bra fits most girls at first. For banded styles, measure under the bust and use our bra size calculator." },
      {
        q: "What is a good bra for a 12-year-old girl?",
        a: "A soft cotton crop bra or beginner bra with no wire and no heavy foam. It should feel like a light vest: snug enough to stay in place and loose enough to play in.",
      },
      { q: "How much does a first bra cost?", a: "Our first bras start from {from}." },
    ],
    filter: { category: "Bras", tag: "teen" },
  },
  {
    slug: "minimiser-bras",
    label: "Minimiser bras",
    title: "Minimizer Bra Price in Pakistan",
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
  },
  {
    slug: "front-open-bras",
    label: "Front-open bras",
    title: "Front Open Bra Price in Pakistan",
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
      {
        q: "Front open bra kis ke liye behtar hai?",
        a: "Un khawateen ke liye jin ke kandhon mein dard ho ya jinhein peeche hook lagana mushkil lagta ho. Button ya zip aage hoti hai, is liye pehenna aur utaarna asaan hai.",
        roman: true,
      },
    ],
    filter: { category: "Bras", style: "Front-Open Bra" },
  },

  // ─── Other categories ─────────────────────────────────────────────────
  {
    slug: "panties",
    label: "Panties",
    title: "Panties & Ladies Underwear Price in Pakistan",
    h1: "Panties & underwear for women",
    description:
      "Ladies panties and underwear online in Pakistan: everyday briefs, seamless no-show and high-waist styles and period panties. Cash on Delivery.",
    intro: "Everyday briefs, smooth seamless styles and period panties with a wide, layered gusset.",
    bodyTitle: "Comfortable everyday underwear",
    body: [
      "Comfortable underwear starts with the right fabric and fit. Our seamless briefs are cut in smooth, cool-touch stretch fabric with laser-cut edges that don't show under clothes, and our period panty has a wide, layered gusset for extra protection on heavy days.",
      "Panties come in {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "What panty size am I?", a: "Measure your hips at the widest point and compare with the size chart on each product. If you're between sizes, size up for comfort." },
      {
        q: "Can I exchange panties?",
        a: `For hygiene reasons panties can only be exchanged unopened, in their original sealed packaging, within ${site.exchangeDays} days.`,
      },
      { q: "How much do panties cost?", a: "Our panties start from {from}." },
      {
        q: "Is a period panty reusable?",
        a: "Yes. It's a washable panty with a wide, layered gusset. Wear it alone on light days or with a pad on heavy days, rinse it in cold water and then wash it as usual.",
      },
      {
        q: "Panty ka sahi size kaise chunein?",
        a: "Hips ke sab se chaure hisse ka naap lein aur product ke size chart se milaein. Agar naap do sizes ke darmiyan ho to bara size lein.",
        roman: true,
      },
    ],
    filter: { category: "Panties" },
  },
  {
    slug: "bra-panty-sets",
    label: "Bra & panty sets",
    title: "Bra & Panty Set Price in Pakistan",
    h1: "Bra & panty sets",
    description:
      "Matching bra and panty sets for every day, gifting and the bridal trousseau. Cash on Delivery in Pakistan.",
    intro: "Matching sets for every day, for gifting and for your wedding trousseau.",
    bodyTitle: "Why buy a matching set",
    body: [
      "A matching set is the easiest way to feel put-together. Each set lists its bra size and the matching panty size on the product page.",
      "Sets make thoughtful gifts too, especially for a bride-to-be.",
    ],
    faqs: [
      { q: "How do sizes work for sets?", a: "You choose the bra size and the panty comes in the matching size. The product page shows how they pair." },
      { q: "How much does a bra and panty set cost?", a: "Our sets start from {from}." },
    ],
    filter: { category: "Bra & Panty Sets" },
  },
  {
    slug: "nightwear",
    label: "Nightwear",
    title: "Night Dress for Women – Price in Pakistan",
    h1: "Night dresses & nightwear for women",
    description:
      "Night dresses for women in Pakistan: nighties, satin gown sets, night suits, pyjamas and bridal sets. Cash on Delivery, 7-day size exchange.",
    intro: "Satin nighties and robe sets, soft pyjama sets and night suits, and bridal nightwear for your trousseau.",
    bodyTitle: "Choosing nightwear",
    body: [
      "Good nightwear is soft, breathable and easy to sleep in. Cotton-blend pyjama sets and night suits suit everyday nights, while satin nighties and gown sets are made for special occasions and the bridal trousseau.",
      "Our nightwear comes in {sizes}, with relaxed cuts. Check the size chart on each product for chest and length.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is satin or cotton nightwear better?", a: "Cotton breathes best on hot nights; satin feels smooth and looks elegant, which is why it's popular for bridal nightwear." },
      { q: "What is the price of a night dress in Pakistan?", a: "Our night dresses and night suits start from {from}. Three- and four-piece sets with a robe cost more." },
      {
        q: "Night dress, nighty, night suit or gown: what's the difference?",
        a: "A nighty (or night dress) is one piece. A night suit, also called a sleeping suit or pyjama set, is a top and trousers. A gown is the robe worn over either of them.",
      },
      COD_FAQ,
    ],
    filter: { category: "Nightwear" },
  },
  {
    slug: "nighties",
    label: "Nighties",
    title: "Nighty Price in Pakistan – Nighties & Gown Sets",
    h1: "Nighties & gown sets",
    description:
      "Nighties for women in Pakistan: long and short satin nighties and 2, 3 and 4-piece sets with a gown. Cash on Delivery, 7-day size exchange.",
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
      {
        q: "Nighty ki price kitni hai?",
        a: "Hamari nighty aur gown set {from} se shuru hote hain. 3 ya 4 piece set mein gown, nighty, cami aur shorts shamil hote hain, is liye un ki price zyada hoti hai.",
        roman: true,
      },
      { q: "Is a satin nighty hot in summer?", a: "Satin feels cool against the skin but doesn't absorb sweat like cotton. For the hottest nights a cotton-blend pyjama set is cooler." },
    ],
    filter: { category: "Nightwear", style: "Gown Set" },
  },
  {
    slug: "pyjama-sets",
    label: "Pyjama sets",
    title: "Night Suit for Women – Price in Pakistan",
    h1: "Night suits & pyjama sets for women",
    description:
      "Ladies night suits and pyjama sets in Pakistan: soft jersey, piped satin and cosy lounge sets, top and trousers. Cash on Delivery, size exchange.",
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
      { q: "What is the price of a ladies night suit?", a: "Our night suits and pyjama sets start from {from}, top and trousers included." },
      {
        q: "Ladies night suit kaunsa lein, cotton ya satin?",
        a: "Roz ke liye naram jersey ya cotton night suit behtar hai. Satin night suit mulayam aur chamakdar hota hai, is liye mehmanon, safar aur khaas mauqon ke liye acha lagta hai.",
        roman: true,
      },
    ],
    filter: { category: "Nightwear", style: "Pyjama Set" },
  },
  {
    slug: "bridal-nightwear",
    label: "Bridal nightwear",
    title: "Bridal Nighty Set Price in Pakistan",
    h1: "Bridal nightwear",
    description:
      "Bridal nighties, satin robe sets and honeymoon nightwear for your trousseau, lace-trimmed in rich colours. Cash on Delivery, 7-day size exchange.",
    intro: "Satin and lace nightwear sets for the wedding night, the honeymoon and your bridal trousseau.",
    bodyTitle: "Bridal nightwear for your trousseau",
    body: [
      "Most brides want nightwear for the first nights after the wedding and the honeymoon that feels special but is still comfortable to sleep in. Our bridal sets pair satin nighties, lace bralettes and camis with matching robes, so one set covers getting ready, relaxing and sleeping.",
      "Order three to four weeks before the wedding so there's time for a size exchange if you need one.",
      DELIVERY,
    ],
    faqs: [
      { q: "How many nightwear sets does a bride need?", a: "Most brides pack two to four: a special set for the wedding night, one or two satin sets for the honeymoon and a comfortable pyjama set." },
      { q: "What is the price of a bridal nighty set?", a: "Our bridal nighty sets start from {from}." },
      { q: "When should I order bridal nightwear?", a: "Three to four weeks before the wedding, so there's time for an exchange if the size isn't right." },
      {
        q: "Shaadi ke liye nighty set mein kya kya hona chahiye?",
        a: "Aik lambi ya choti nighty aur us ke saath matching gown kaafi hota hai. 3 ya 4 piece set mein cami aur shorts bhi hote hain, jo baad mein alag alag bhi pehne ja sakte hain.",
        roman: true,
      },
    ],
    filter: { category: "Nightwear", tag: "bridal" },
  },
  {
    slug: "satin-nightwear",
    label: "Silk & satin nightwear",
    title: "Silk Nighty & Satin Night Suit Price in Pakistan",
    h1: "Silk & satin nightwear",
    description:
      "Smooth satin nighties, gown sets and night suits with the look and feel of silk, for women in Pakistan. Cash on Delivery, 7-day size exchange.",
    intro: "Glossy satin nighties, gown sets and night suits, with the look and feel of silk at an easier price.",
    bodyTitle: "Silk or satin: what are you buying?",
    body: [
      "Silk is a natural fibre. Satin is a way of weaving that gives a fabric one smooth, shiny side. Most nightwear sold as 'silk' in Pakistan is really satin, and ours is satin too: we'd rather say so plainly. You get the same shine and soft drape, at a lower price, in a fabric that's easier to wash.",
      "Satin glides over the skin instead of clinging, which is why it's the favourite for weddings, gifts and cooler evenings. On the hottest nights a cotton-blend pyjama set is cooler. Sizes here: {sizes}.",
      "To keep the shine, wash satin inside out in cool water, by hand or in a mesh bag, and dry it in the shade.",
      DELIVERY,
    ],
    faqs: [
      { q: "Is your silk nightwear real silk?", a: "No, it's satin with a silky finish. Pure silk costs many times more and needs very gentle washing. Each product page names its fabric." },
      { q: "What is the price of a silk nighty in Pakistan?", a: "Our satin nighties, gown sets and night suits start from {from}." },
      { q: "Does satin shrink in the wash?", a: "Not in cool water. Heat is what spoils it, so skip hot water and the dryer, and iron on the inside at a low setting." },
      {
        q: "Silk aur satin nighty mein kya farq hai?",
        a: "Silk asli resham hota hai aur kaafi mehnga hota hai. Satin chamakdar, mulayam kapra hai jo silk jaisa lagta hai, magar sasta hai aur dhona asaan hai. Hamari nighties satin ki hain.",
        roman: true,
      },
    ],
    filter: { category: "Nightwear", group: "satin" },
  },
  {
    slug: "winter-night-suits",
    label: "Winter night suits",
    title: "Winter Night Suits for Women in Pakistan",
    h1: "Winter night suits",
    description:
      "Long-sleeve night suits for cold nights: soft jersey pyjamas and plush velvet for women in Pakistan. Cash on Delivery, 7-day size exchange.",
    intro: "Long sleeves, full-length trousers and soft, warm fabrics for cold nights and slow mornings.",
    bodyTitle: "Choosing a winter night suit",
    body: [
      "For winter, look for long sleeves, full-length trousers and an elastic waist that stays put while you sleep. Velvet is the warmest and looks smart enough for guests. Jersey is lighter and softer, and better if you get warm under a razai.",
      "If your house is very cold in the morning, choose a set that comes with a robe, or wear a camisole underneath: two thin layers keep you warmer than one thick one. Sizes here: {sizes}.",
      DELIVERY,
    ],
    faqs: [
      { q: "Which night suit is warmest for winter?", a: "Velvet, especially a set with a long robe. Long-sleeve jersey is a good everyday choice for milder nights." },
      { q: "What is the price of a winter night suit?", a: "Our winter night suits start from {from}." },
      {
        q: "Sardiyon ke liye kaunsa night suit behtar hai?",
        a: "Velvet sab se garam hota hai. Roz ke liye poori aasteen wala jersey night suit aaram deh rehta hai, aur zyada sardi ho to us ke upar gown pehen lein.",
        roman: true,
      },
    ],
    filter: { category: "Nightwear", group: "winter" },
  },
  {
    slug: "shapewear",
    label: "Shapewear",
    title: "Body Shaper Price in Pakistan",
    h1: "Body shapers & shapewear",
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
      {
        q: "Does a body shaper reduce belly fat?",
        a: "No. A shaper smooths and supports your shape while you're wearing it. It doesn't burn fat, and nobody should promise you that it does.",
      },
      {
        q: "Body shaper kis kapre ke neeche pehen sakte hain?",
        a: "Saree, lehnga, maxi aur fitted kameez ke neeche. Skin colour ka shaper halke rang ke kapron mein bhi nazar nahi aata.",
        roman: true,
      },
    ],
    filter: { category: "Shapewear" },
  },
  {
    slug: "camisoles-slips",
    label: "Camisoles & slips",
    title: "Ladies Camisole & Inner Shameez Price in Pakistan",
    h1: "Camisoles & slips",
    description:
      "Cotton camisoles to wear as an inner shameez under sheer kurtas, lawn and chiffon, in skin tones, black and white. Cash on Delivery.",
    intro: "Soft camisoles and slips to wear as an inner under sheer lawn, chiffon and net.",
    bodyTitle: "The camisole: a wardrobe essential",
    body: [
      "A camisole or slip is a wardrobe essential in Pakistan, for wearing under sheer lawn shirts, net and chiffon outfits. Ours come in skin tones, black and white, so they work under almost anything.",
      "Sizes: {sizes}. Choose your usual size; a camisole should skim the body without pulling.",
    ],
    faqs: [
      { q: "What colour slip should I wear under white lawn?", a: "Choose one close to your skin tone. It shows through less than white." },
      {
        q: "What is the difference between a camisole and a shameez?",
        a: "Both are worn under your clothes so nothing shows through. A shameez is usually a longer, looser cotton slip for under kameez. A camisole is shorter and fitted, with thin straps that adjust or stretch.",
      },
      { q: "How much does a camisole cost?", a: "Our camisoles start from {from}." },
      {
        q: "White ya lawn ke kapron ke neeche kaunsa rang pehnein?",
        a: "Apni skin ke rang jaisi camisole ya shameez pehnein. White rang halke kapron ke neeche zyada nazar aata hai.",
        roman: true,
      },
    ],
    filter: { category: "Camisoles & Slips" },
  },

  // ─── Across categories ─────────────────────────────────────────────────
  {
    slug: "bridal-lingerie",
    label: "Bridal",
    title: "Bridal Lingerie in Pakistan – Bras & Nighty Sets",
    h1: "Bridal lingerie",
    description:
      "Bridal lingerie for your trousseau: lace bras, satin nighties and robe sets in rich bridal colours. Cash on Delivery, 7-day size exchange.",
    intro: "Lace bras, satin nighties and robe sets for the bridal trousseau.",
    bodyTitle: "Building a bridal trousseau",
    body: [
      "Your trousseau deserves pieces that feel as special as the occasion. Our bridal edit brings together lace bras for heavy wedding blouses and satin nightwear sets for the wedding night and honeymoon.",
      "Order in good time before the wedding so there's room for a size exchange if needed.",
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
  },
  {
    slug: "seamless-lingerie",
    label: "Seamless",
    title: "Seamless Bras, Panties & Shapers in Pakistan",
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
  },
  {
    slug: "plus-size-lingerie",
    label: "Plus size",
    title: "Big Size & Plus Size Bra Price in Pakistan",
    h1: "Plus size & big size bras",
    description:
      "Big size bras for women in Pakistan: bands from 40 up and XXL or larger, with wide straps and full cups for support. Cash on Delivery.",
    intro: "Every piece we stock in bands from 40 up and in XXL or larger, all on one page.",
    bodyTitle: "Support for fuller figures",
    body: [
      "Fuller busts need real support: a wide, firm band, broad straps and cups that cover the whole bust. Non-padded full cups are often more comfortable than foam, because they hold the shape without adding bulk.",
      "The bigger sizes on this page right now: {sizes}. Use the bra size calculator if you've been wearing the same size for years; many women find a smaller band and a larger cup fit far better.",
      DELIVERY,
    ],
    faqs: [
      { q: "Which big sizes do you have?", a: "Right now: {sizes}. The size buttons on each product show what's in stock." },
      {
        q: "Bara size kaise pata chalega, 40 ya 42?",
        a: "Chhati ke bilkul neeche naap lein. 39 ya 40 inch ho to band 40, aur 41 ya 42 inch ho to band 42. Phir size calculator se cup maloom karein.",
        roman: true,
      },
      { q: "How much do plus size bras cost?", a: "Our plus size styles start from {from}." },
    ],
    filter: { group: "big-size" },
  },
  {
    slug: "maternity-nursing-bras",
    label: "Maternity",
    title: "Nursing & Maternity Bra Price in Pakistan",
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
  },
  {
    slug: "sale",
    label: "Sale",
    title: "Ladies Undergarments Sale in Pakistan",
    h1: "Sale",
    description:
      "Lingerie on sale: discounted bras, panties, sets and nightwear while stocks last. Cash on Delivery across Pakistan.",
    intro: "Reduced prices on bras, panties, sets and nightwear, while stocks last.",
    bodyTitle: "About the sale",
    body: ["Sale prices apply while stock lasts. Popular sizes go first, so if you see your size, don't wait too long."],
    faqs: [],
    filter: { sale: true },
  },
];

export function getCollection(slug: string): Collection | undefined {
  return collections.find((c) => c.slug === slug);
}

/** The product columns that decide which pages it is on (Prisma select), and how to read them. */
export const pageFactsSelect = {
  category: true,
  style: true,
  tags: true,
  compareAtCents: true,
  fabric: true,
  description: true,
  sizeOptions: true,
} as const;

export function pageFacts(p: {
  category: string;
  style: string;
  tags: unknown;
  compareAtCents: number | null;
  fabric: string;
  description: string;
  sizeOptions: unknown;
}): PageFacts {
  return {
    category: p.category,
    style: p.style,
    tags: parseStringList(p.tags),
    onSale: p.compareAtCents != null,
    fabric: p.fabric,
    description: p.description,
    sizes: parseStringList(p.sizeOptions),
  };
}

/**
 * Collection pages a product appears on (same rules as the shop filters in
 * src/lib/product-query.ts) — shown in the admin product form.
 */
export function collectionsFor(p: PageFacts): Collection[] {
  return collections.filter(({ filter: f }) => {
    if (f.category && f.category !== p.category) return false;
    if (f.style && f.style !== p.style.trim()) return false;
    if (f.tag && !p.tags.includes(f.tag)) return false;
    if (f.sale && !p.onSale) return false;
    if (f.group && !GROUPS[f.group].test(p)) return false;
    return true;
  });
}

/** True for a page that shows part of a category, or pieces from several. */
export function isNarrow({ filter: f }: Collection): boolean {
  return Boolean(f.tag || f.style || f.sale || f.group);
}

/** The collection page that is just this category (for breadcrumbs/links). */
export function collectionForCategory(category: string): Collection | undefined {
  return collections.find(
    (c) => c.filter.category === category && !isNarrow(c)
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
