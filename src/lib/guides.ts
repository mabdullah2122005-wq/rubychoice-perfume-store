// Fit & style guides — long-form articles that answer what shoppers search
// for ("how to measure bra size", "ladies inner wear names with pictures"…).
// Each one links into the matching shop collections. Pictures of the pieces are
// our own product photos on white; pieces for girls never show a model.

/** One kind of piece in a picture list. */
export type GuideItem = {
  name: string;
  /** Its name in Urdu script. */
  urdu?: string;
  /** Other names for it. */
  note?: string;
  text: string;
  img: string;
  alt: string;
  /** The shop page that sells it. */
  href: string;
};

/** Shown in this order: paragraphs, bullet list, table, live prices, pictures. */
export type GuideSection = {
  h: string;
  p?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  /** Collection slugs: a table of their lowest price today. */
  prices?: string[];
  items?: GuideItem[];
};

export type Guide = {
  slug: string;
  /** Roman Urdu guides; the rest are English. */
  lang?: "ur-Latn";
  title: string; // H1
  metaTitle: string; // ≤60 chars; seoTitle() adds the brand when it fits
  description: string;
  excerpt: string;
  published: string; // ISO date
  updated: string; // ISO date
  readMins: number;
  image: string;
  sections: GuideSection[];
  related: string[]; // collection slugs
};

export const guides: Guide[] = [
  {
    slug: "how-to-measure-bra-size",
    title: "How to Measure Your Bra Size at Home",
    metaTitle: "How to Measure Bra Size at Home (Step by Step + Chart)",
    description:
      "Measure your bra size at home in two minutes with a soft tape. Step-by-step method, band and cup chart, sister sizes, and how to check the fit.",
    excerpt:
      "All you need is a soft measuring tape and two minutes. Here's the simple method, the chart, and how to tell if a bra really fits.",
    published: "2026-12-06",
    updated: "2026-12-06",
    readMins: 5,
    image: "/products/lingerie-photos/bra-blue-lace-hanging.jpg",
    related: ["bras", "non-padded-bras", "plus-size-lingerie"],
    sections: [
      {
        h: "What you need",
        p: [
          "A soft measuring tape (the kind used by tailors), a mirror, and a bra you find comfortable. Wear a non-padded bra or no bra so the measurement isn't changed by padding.",
        ],
      },
      {
        h: "Step 1: Measure under your bust (band)",
        p: [
          "Wrap the tape snugly around your ribcage, right under your bust where a bra band sits. Keep it level all the way round and breathe out normally. Write the number down in inches.",
          "Round it to the nearest whole inch. If that is an odd number, go up one to the next even number. That's your band size. For example, 31 inches becomes 32, 32 stays 32, and 33.5 inches rounds to 34.",
        ],
      },
      {
        h: "Step 2: Measure across the fullest part (bust)",
        p: [
          "Now wrap the tape loosely around the fullest part of your bust, usually across the nipples. Don't pull it tight. Keep the tape straight across your back.",
        ],
      },
      {
        h: "Step 3: Work out your cup",
        p: ["Subtract your band size from your bust measurement. Each inch of difference is one cup size:"],
        list: [
          "1 inch (or less): A cup",
          "2 inches: B cup",
          "3 inches: C cup",
          "4 inches: D cup",
          "5 inches: DD cup",
        ],
      },
      {
        h: "Worked example",
        p: [
          "Under bust 33 inches rounds to a 34 band. Bust 37 inches. 37 minus 34 is 3 inches, which is a C cup. Your size is 34C.",
          "Our bra size calculator does this maths for you and suggests sister sizes too.",
        ],
      },
      {
        h: "Sister sizes: when the band or cups feel wrong",
        p: [
          "Cup volume depends on the band. A 34C, 32D and 36B all hold the same volume of breast tissue. These are called sister sizes.",
          "If the cups fit but the band is loose, go down a band and up a cup (34C to 32D). If the band is tight but the cups fit, go up a band and down a cup (34C to 36B).",
        ],
      },
      {
        h: "How to check the fit",
        list: [
          "The band sits level and firm. You should fit two fingers under it, no more.",
          "Fasten a new bra on the loosest hook. Move inwards as the band stretches over time.",
          "No spilling over the top or sides of the cups, and no gaps or wrinkles in the fabric.",
          "The centre panel between the cups lies flat against your chest (for underwired bras).",
          "Straps stay up without digging in. Most of the support should come from the band, not the straps.",
        ],
      },
      {
        h: "How often should you re-measure?",
        p: [
          "Measure again every six months, and after weight change, pregnancy, breastfeeding or starting a new exercise routine. Your size changes more often than you think.",
        ],
      },
    ],
  },
  {
    slug: "padded-vs-non-padded-bra",
    title: "Padded vs Non-Padded Bra: Which Should You Choose?",
    metaTitle: "Padded vs Non-Padded Bra: Differences, Pros & Cons",
    description:
      "Padded or non-padded bra? Compare comfort, shape, coverage and breathability, and see which suits everyday wear, lawn shirts, summer and sport.",
    excerpt:
      "Both have a place in your drawer. Here's how they differ, and which one to reach for in Pakistani summers, under lawn shirts, and for everyday comfort.",
    published: "2026-12-06",
    updated: "2026-12-06",
    readMins: 4,
    image: "/products/lingerie-photos/bras-nude-black.jpg",
    related: ["padded-bras", "non-padded-bras", "cotton-bras", "push-up-bras", "wire-free-bras"],
    sections: [
      {
        h: "What is a padded bra?",
        p: [
          "A padded bra has a layer of foam or fibre built into the cups. It gives a smooth, rounded shape and hides the nipple under fitted or light-coloured clothes. Light padding (often called a T-shirt bra or moulded cup) keeps your natural size; push-up padding is thicker at the bottom to lift and add volume.",
        ],
      },
      {
        h: "What is a non-padded bra?",
        p: [
          "A non-padded bra has cups made of one or two layers of fabric, usually cotton or lace. It follows your natural shape, is lighter and breathes much better, which matters in the Pakistani heat.",
        ],
      },
      {
        h: "Quick comparison",
        list: [
          "Comfort in summer: non-padded wins. Cotton breathes and dries fast.",
          "Smooth look under fitted kurtas and lawn: padded wins. No lines, no show-through.",
          "Shape and lift: padded (especially push-up).",
          "Everyday and sleep: non-padded or wire-free.",
          "Teenagers and first bras: soft non-padded or lightly padded wire-free.",
          "Fuller busts: non-padded full-coverage cups often give better support and less bulk.",
        ],
      },
      {
        h: "Which should you buy?",
        p: [
          "Most women do best with both: two or three non-padded cotton bras for home and hot days, and one or two lightly padded T-shirt bras for fitted or sheer outfits. Add a push-up for special occasions if you like extra shape.",
        ],
      },
      {
        h: "Care tips for padded bras",
        list: [
          "Hand wash in cold water and never twist the cups.",
          "Dry flat and reshape the cups while damp.",
          "Store cups nested inside each other, never folded in half.",
        ],
      },
    ],
  },
  {
    slug: "bridal-lingerie-checklist",
    title: "Bridal Lingerie Checklist for Pakistani Brides",
    metaTitle: "Bridal Lingerie Checklist: What to Pack in Your Trousseau",
    description:
      "A practical bridal lingerie checklist for Pakistani brides: bras for heavy lehngas, everyday sets, nightwear and robes, shapewear, and when to shop.",
    excerpt:
      "From the bra you'll wear under a heavy lehnga to nightwear for the first week, here's what to pack in your trousseau, and when to buy it.",
    published: "2026-12-06",
    updated: "2026-12-06",
    readMins: 5,
    image: "/products/lingerie-photos/lace-ivory.jpg",
    related: ["bridal-lingerie", "bridal-nightwear", "nighties", "bra-panty-sets", "shapewear"],
    sections: [
      {
        h: "When to shop",
        p: [
          "Start four to six weeks before the wedding. That gives you time to try sizes, exchange anything that doesn't fit, and wear your event bras once at home before the big day. Measure again close to the date if you've been dieting.",
        ],
      },
      {
        h: "For the events",
        list: [
          "One supportive bra in skin tone for under the heavy bridal lehnga or sharara. Choose a full-coverage or lightly padded style with wide straps, because the outfit is heavy.",
          "A strapless or multiway bra if any of your blouses have wide necks.",
          "A seamless shaping brief or high-waist shaper for a smooth line under fitted shirts.",
          "A slip or camisole for sheer chiffon and net outfits.",
        ],
      },
      {
        h: "For after the wedding",
        list: [
          "Two or three lace bra and panty sets in your favourite colours (ruby and maroon are classic).",
          "A satin nighty and robe set for the first nights.",
          "Comfortable cotton pyjama sets for relaxed days and travel.",
          "A pack of everyday cotton panties and two everyday T-shirt bras.",
        ],
      },
      {
        h: "Fit and comfort tips",
        list: [
          "Lace looks beautiful but choose sets with soft lining so they're comfortable for hours.",
          "Pick the same band size for all your bras so they fit consistently.",
          "Wash new lingerie once before wearing.",
          "Pack a small lingerie bag for hand washing while travelling.",
        ],
      },
    ],
  },
  {
    slug: "types-of-bras",
    title: "Types of Bras in Pakistan: Names, Pictures & Uses",
    metaTitle: "Types of Bras in Pakistan: Names, Pictures & Uses",
    description:
      "Every type of bra with its name, a picture and what to wear it with: padded, foam, cotton, net, push-up, sports, front-open, minimiser and more.",
    excerpt: "Thirteen kinds of bra in plain words, the names shops use for them, and which one goes under which clothes.",
    published: "2026-12-06",
    updated: "2026-12-20",
    readMins: 7,
    image: "/editorial/lace-bras-wide.jpg",
    related: ["t-shirt-bras", "push-up-bras", "full-coverage-bras", "bralettes", "sports-bras", "minimiser-bras", "front-open-bras", "lace-bras", "maternity-nursing-bras"],
    sections: [
      {
        h: "Bra names with pictures",
        p: [
          "Two more you may hear about: a nursing bra has clips that open the cups for breastfeeding, and a strapless or multiway bra has straps you can take off for wide necks.",
        ],
        items: [
          { name: "T-shirt bra", text: "Smooth moulded cups with light padding and no seams. Nothing shows under a fitted kurta. The best all-rounder.", img: "/products/rc/everyday-moulded-bra/skin-1.jpg", alt: "Skin-colour moulded T-shirt bra", href: "/shop/t-shirt-bras" },
          { name: "Padded (foam) bra", text: "Foam-lined cups that keep their shape. Light padding keeps your natural size; thick padding adds to it.", img: "/products/rc/love-wire-free-padded-bra/skin-1.jpg", alt: "Skin-colour padded bra without a wire", href: "/shop/padded-bras" },
          { name: "Push-up bra", text: "Thicker padding at the bottom of the cup to lift and bring the bust together. For deeper necklines and events.", img: "/products/rc/plunge-push-up-bra/maroon-1.jpg", alt: "Maroon plunge push-up bra", href: "/shop/push-up-bras" },
          { name: "Full-coverage bra", text: "Cups cover the whole bust. Steady and comfortable for fuller busts and long days.", img: "/products/rc/geometric-lace-bra/black-1.jpg", alt: "Black full-coverage bra in geometric lace", href: "/shop/full-coverage-bras" },
          { name: "Non-padded cotton bra", text: "Soft fabric cups with no foam. Cool in summer and easy to wash.", img: "/products/rc/embroidered-cotton-bra/skin-1.jpg", alt: "Skin-colour cotton bra with light embroidery", href: "/shop/cotton-bras" },
          { name: "Lace or net bra", text: "Sheer or patterned cups, with or without a lining. The one most shops call a fancy bra.", img: "/products/rc/lace-balconette-bra/black-1.jpg", alt: "Black floral lace bra", href: "/shop/lace-bras" },
          { name: "Bralette", text: "Soft, with no wire. Light support, and very comfortable for smaller cups or at home.", img: "/products/rc/seamless-pull-on-bra/skin-1.jpg", alt: "Skin-colour pull-on bra with wide straps", href: "/shop/bralettes" },
          { name: "Sports bra", text: "A firm band and wide straps that hold the bust still while you move.", img: "/products/rc/front-zip-sports-bra/pink-1.jpg", alt: "Pink sports bra with a zip at the front", href: "/shop/sports-bras" },
          { name: "Front-open bra", text: "Opens at the front with buttons, hooks or a zip. Easier if your shoulders hurt or you can't reach behind.", img: "/products/rc/front-button-cotton-bra/pink-1.jpg", alt: "Pink cotton bra with buttons at the front", href: "/shop/front-open-bras" },
          { name: "Minimiser bra", text: "Spreads a fuller bust so it looks a little smaller under shirts and kameez.", img: "/products/rc/full-support-minimiser-bra/black-1.jpg", alt: "Black minimiser bra with wide straps", href: "/shop/minimiser-bras" },
          { name: "Beginner bra", text: "Soft cotton with no wire, for girls wearing a bra for the first time.", img: "/products/rc/cotton-crop-bra/ivory-2.jpg", alt: "Ivory cotton crop bra", href: "/shop/beginner-bras" },
        ],
      },
      {
        h: "What shops call them",
        p: [
          "Ask for a bra in a bazaar and you'll hear different names for the same thing:",
        ],
        list: [
          "Brazier, brazer: a bra. It's a local spelling of brassiere.",
          "Foam bra: a padded bra. Single foam is light padding, double foam is thick.",
          "Net bra or jali bra: sheer lace or mesh cups with no lining.",
          "Fancy bra: anything in lace, mesh or embroidery.",
          "Blouse bra: cut like a short top, with a deep band and wide straps.",
          "Button bra: a front-open bra.",
          "Wired or non-wired: with or without a metal wire under the cups.",
          "Free size or stretch bra: one size that stretches, with no band or cup number.",
        ],
      },
      {
        h: "Which bra under which clothes?",
        list: [
          "White or light lawn: a smooth T-shirt bra in your skin tone.",
          "Fitted or silky shirts: moulded cups with no seams or lace.",
          "Heavy bridal outfits: a full-coverage bra with wide straps.",
          "Deep necks: a plunge or push-up bra.",
          "School uniform: a cotton crop or beginner bra.",
          "At home and for sleep: a bralette or a soft cotton bra with no wire.",
        ],
      },
      {
        h: "Building a basic bra wardrobe",
        list: [
          "Two T-shirt bras in skin tone and black",
          "Two or three non-padded cotton bras for home and summer",
          "One sports bra",
          "One push-up or lace bra for occasions",
        ],
      },
    ],
  },
  {
    slug: "how-to-wash-bras",
    title: "How to Wash Bras and Lingerie So They Last Longer",
    metaTitle: "How to Wash Bras & Lingerie (Hand Wash and Machine)",
    description:
      "Simple washing and drying steps that keep bras, lace and padded cups in shape for longer, plus how often to wash and when to replace.",
    excerpt:
      "Heat and twisting ruin bras faster than wearing them. A few simple habits double how long your lingerie lasts.",
    published: "2026-12-06",
    updated: "2026-12-06",
    readMins: 3,
    image: "/editorial/lace-white.jpg",
    related: ["bras", "panties", "bra-panty-sets"],
    sections: [
      {
        h: "How often to wash",
        list: [
          "Bras: after two or three wears, more often in summer.",
          "Panties and sports bras: after every wear.",
          "Nightwear: once or twice a week.",
        ],
      },
      {
        h: "Hand washing (best)",
        list: [
          "Fasten the hooks so they don't snag.",
          "Soak for 10 minutes in cool water with a little mild detergent.",
          "Gently squeeze the suds through. Don't rub or twist.",
          "Rinse in cool water and press out water with a towel.",
        ],
      },
      {
        h: "Machine washing",
        p: [
          "If you must, use a mesh lingerie bag, the delicate cycle and cold water. Never wash bras with jeans or anything with zips.",
        ],
      },
      {
        h: "Drying",
        list: [
          "Dry flat or hang from the centre gore, not by the straps (wet straps stretch).",
          "Dry in shade. Strong sun fades colours and weakens elastic.",
          "Never tumble dry or iron.",
        ],
      },
      {
        h: "When to replace",
        p: [
          "Replace a bra when the band rides up even on the tightest hook, the straps no longer hold, or the underwire starts poking through. With care, a good bra lasts six to twelve months of regular wear.",
        ],
      },
    ],
  },
  {
    slug: "bra-price-in-pakistan",
    title: "How Much Does a Bra Cost in Pakistan? 2026 Price Guide",
    metaTitle: "How Much Does a Bra Cost in Pakistan? (2026 Guide)",
    description:
      "Cotton, padded, net, push-up and sports bra prices in Pakistan, what makes one cost more than another, and what to check before you pay.",
    excerpt: "What each kind of bra costs today, why one is Rs 800 and another Rs 3,000, and what's worth paying for.",
    published: "2026-12-17",
    updated: "2026-12-20",
    readMins: 5,
    image: "/products/lingerie-photos/bras-rail.jpg",
    related: ["bras", "cotton-bras", "padded-bras", "wire-free-bras", "beginner-bras"],
    sections: [
      {
        h: "Quick answer",
        p: [
          "In December 2026, online shops in Pakistan list plain cotton bras at roughly Rs 350 to 700, lace and net bras at Rs 650 to 1,500, padded bras at Rs 800 to 2,500, and underwired or push-up bras at Rs 1,500 to 3,000. Bridal pieces and imported brands go higher.",
          "The cheapest ones are often basic free-size pieces. A bra made in real band and cup sizes usually costs more, and has a much better chance of fitting.",
        ],
      },
      {
        h: "Our prices today",
        p: [
          "These are the lowest prices at Ruby Choice right now for each kind. They update by themselves when a price changes.",
        ],
        prices: ["beginner-bras", "cotton-bras", "bralettes", "wire-free-bras", "front-open-bras", "padded-bras", "lace-bras", "push-up-bras", "minimiser-bras", "sports-bras"],
      },
      {
        h: "What makes one bra cost more than another",
        list: [
          "Fabric: soft cotton and smooth microfibre cost more than thin polyester, but they feel better and last longer.",
          "Padding: moulded and push-up cups need shaped foam, so they cost more than unlined cups.",
          "Underwire: a wired bra needs sewn channels and a properly curved wire.",
          "Lace and embroidery: good stretch lace is soft against the skin; cheap lace scratches.",
          "Sizes: making every band and cup costs more than making one free size.",
          "Sports features: firm bands, mesh panels and zips add cost.",
        ],
      },
      {
        h: "Is a cheap bra worth it?",
        p: [
          "Only if it fits. A bra in the wrong size digs in, rides up and gets thrown to the back of the drawer, so you end up paying twice. With the right size and a decent fabric, one bra lasts six to twelve months of regular wear.",
        ],
      },
      {
        h: "What to check before you pay",
        list: [
          "Band and cup sizes, not just small, medium and large, unless it's a bralette or crop bra.",
          "Fabric, especially if you have sensitive skin or live somewhere hot.",
          "Light or thick padding, and whether there's a wire.",
          "An exchange policy, in case the size is wrong.",
          "The delivery charge. A low price with a high delivery fee isn't a low price.",
        ],
      },
      {
        h: "How to save",
        list: [
          "Buy two or three everyday bras together to reach free delivery.",
          "Measure first with the bra size calculator, so you don't pay to send a wrong size back.",
          "Wash by hand and dry in the shade. Heat is what ruins elastic.",
        ],
      },
    ],
  },
  {
    slug: "ladies-undergarments-guide",
    title: "Ladies Inner Wear Names with Pictures (English & Urdu)",
    metaTitle: "Ladies Inner Wear Names with Pictures (English & Urdu)",
    description:
      "Ladies undergarments names with pictures in English and Urdu: bra, panty, camisole, shameez, body shaper, nighty and night suit, and what each is for.",
    excerpt: "What every piece is called in English, in Urdu and at the shop counter, with a picture of each and what it's for.",
    published: "2026-12-17",
    updated: "2026-12-20",
    readMins: 6,
    image: "/editorial/first-layers-wide.jpg",
    related: ["bras", "panties", "camisoles-slips", "shapewear", "nightwear"],
    sections: [
      {
        h: "Undergarments, inner wear, garments: what do the words mean?",
        p: [
          "Undergarments, innerwear and inner wear all mean the same thing: the pieces worn underneath your clothes, next to your skin. Lingerie means it too, though people usually say it about the prettier pieces. The Urdu word is zer-jama (زیر جامہ), but you'll rarely hear it in a shop.",
          "'Ladies garments' is a wider word. It can mean any women's clothing, from shalwar kameez to coats. If you only want undergarments, say undergarments or inner wear.",
          "In everyday Urdu people use the English names, so the Urdu spellings below are the ones you'll see on shop boards and packets.",
        ],
      },
      {
        h: "Bras",
        items: [
          { name: "Bra", urdu: "برا", note: "Also called brassiere, brazier or brazer", text: "Supports the bust. Sold by band and cup size, or as a free size in stretchy styles.", img: "/products/rc/embroidered-cotton-bra/skin-1.jpg", alt: "Skin-colour cotton bra with light embroidery", href: "/shop/bras" },
          { name: "Padded bra", urdu: "فوم والی برا", note: "Foam bra", text: "Cups lined with foam for a smooth shape under fitted clothes.", img: "/products/rc/love-wire-free-padded-bra/skin-1.jpg", alt: "Skin-colour padded bra without a wire", href: "/shop/padded-bras" },
          { name: "Cotton bra", urdu: "کاٹن برا", note: "Non-padded bra", text: "Light fabric cups with no foam. The coolest choice for summer.", img: "/products/rc/lace-front-cotton-bra/black-1.jpg", alt: "Black cotton bra with lace at the front", href: "/shop/cotton-bras" },
          { name: "Fancy bra", urdu: "فینسی برا", note: "Lace or net bra", text: "Lace or sheer net-style cups, plain or lined, for weddings and special days.", img: "/products/rc/lace-balconette-bra/black-1.jpg", alt: "Black floral lace bra", href: "/shop/lace-bras" },
          { name: "Bralette", urdu: "برالیٹ", note: "Blouse bra, pull-on bra", text: "Soft, with no wire and often no hooks. Easy to wear at home and to sleep in.", img: "/products/rc/seamless-pull-on-bra/skin-1.jpg", alt: "Skin-colour pull-on bra with wide straps", href: "/shop/bralettes" },
          { name: "Sports bra", urdu: "اسپورٹس برا", note: "Gym bra", text: "Holds the bust firmly while you walk, run or exercise.", img: "/products/rc/front-zip-sports-bra/pink-1.jpg", alt: "Pink sports bra with a zip at the front", href: "/shop/sports-bras" },
          { name: "Front-open bra", urdu: "فرنٹ اوپن برا", note: "Button bra", text: "Buttons, hooks or a zip at the front, so there's nothing to reach for behind your back.", img: "/products/rc/front-button-cotton-bra/pink-1.jpg", alt: "Pink cotton bra with buttons at the front", href: "/shop/front-open-bras" },
          { name: "Beginner bra", urdu: "بیگنر برا", note: "First bra, training bra", text: "Soft cotton with no wire, for girls wearing a bra for the first time.", img: "/products/rc/soft-cotton-beginner-bra/pink-1.jpg", alt: "Pink cotton beginner bra", href: "/shop/beginner-bras" },
        ],
      },
      {
        h: "Panties and sets",
        items: [
          { name: "Panty or brief", urdu: "پینٹی", note: "Underwear", text: "The everyday basic. Cotton is the safest choice in hot weather.", img: "/products/rc/cotton-full-brief/black-1.jpg", alt: "Black cotton full brief", href: "/shop/panties" },
          { name: "High-waist panty", urdu: "ہائی ویسٹ پینٹی", text: "Comes up to the waist, so it stays in place and doesn't roll down.", img: "/products/rc/high-waist-lace-side-brief/black-1.jpg", alt: "Black high-waist brief with lace sides", href: "/shop/panties" },
          { name: "Period panty", urdu: "پیریڈ پینٹی", text: "A washable panty with a wide layered gusset for those days of the month.", img: "/products/rc/period-panty/black-1.jpg", alt: "Black period panty", href: "/shop/panties" },
          { name: "Bra and panty set", urdu: "برا پینٹی سیٹ", text: "Two matching pieces sold together.", img: "/products/rc/mesh-keyhole-bra-and-panty-set/red-1.jpg", alt: "Red bra and matching panty with mesh", href: "/shop/bra-panty-sets" },
        ],
      },
      {
        h: "Inners and shapers",
        p: [
          "A shameez (شمیز) is the traditional version of a camisole: a loose cotton slip, usually longer, worn under a kameez. Many women now wear a camisole instead because it sits closer to the body.",
        ],
        items: [
          { name: "Camisole", urdu: "کیمیسول", note: "Cami, inner", text: "A thin top with narrow straps, worn over the bra so a light shirt doesn't show through.", img: "/products/rc/cotton-camisole/skin-1.jpg", alt: "Skin-colour cotton camisole", href: "/shop/camisoles-slips" },
          { name: "Body shaper", urdu: "باڈی شیپر", note: "Shapewear", text: "Firm stretch fabric that smooths the tummy, hips and thighs under formal clothes.", img: "/products/rc/thigh-length-body-shaper/skin-1.jpg", alt: "Skin-colour thigh-length body shaper", href: "/shop/shapewear" },
        ],
      },
      {
        h: "Nightwear",
        items: [
          { name: "Nighty and gown", urdu: "نائٹی اور گاؤن", note: "Night dress, gown set", text: "The nighty is the one-piece dress. The gown is the robe worn over it.", img: "/products/rc/black-satin-slip-and-robe-set/black-5.jpg", alt: "Black satin nighty with a matching robe", href: "/shop/nighties" },
          { name: "Night suit", urdu: "نائٹ سوٹ", note: "Pyjama set, sleeping suit", text: "A top with trousers, in cotton, jersey, satin or velvet.", img: "/products/rc/piped-satin-pyjama-set/black-5.jpg", alt: "Black satin night suit with white piping", href: "/shop/pyjama-sets" },
        ],
      },
      {
        h: "A simple starter drawer",
        list: [
          "Two T-shirt bras, one skin tone and one black",
          "Two or three non-padded cotton bras for home and summer",
          "Seven to ten pairs of everyday panties",
          "One or two skin-tone camisoles",
          "One body shaper for formal outfits",
          "Two night suits or pyjama sets",
        ],
      },
      {
        h: "Buying undergarments online in Pakistan",
        p: [
          "Online you can read the fabric and size in peace and see the price before you decide. At Ruby Choice you pay in cash when the parcel arrives, and you can exchange a size within 7 days (panties only if the pack is still sealed, for hygiene).",
        ],
      },
    ],
  },
  {
    slug: "bridal-nightwear-guide",
    title: "Bridal Nightwear: How to Choose a Bridal Nighty and Honeymoon Sets",
    metaTitle: "Bridal Nightwear Guide: Bridal Nighty & Honeymoon Sets",
    description:
      "How to choose bridal nightwear for the wedding night and honeymoon: nighty vs gown set, satin vs cotton, colours, sizes, how many to pack and when to order.",
    excerpt:
      "Nighty, gown set or pyjamas? Satin or cotton? How many to pack? A calm, practical guide for brides.",
    published: "2026-12-17",
    updated: "2026-12-17",
    readMins: 4,
    image: "/products/lingerie-photos/bridal-robe.jpg",
    related: ["bridal-nightwear", "nighties", "pyjama-sets", "bridal-lingerie"],
    sections: [
      {
        h: "Nighty, gown set or pyjamas?",
        list: [
          "Nighty: a one-piece night dress, short or long. Light and easy to sleep in.",
          "Gown set: a nighty with a matching robe on top. The robe keeps you covered around the house and with family.",
          "Three- and four-piece sets: a robe plus a nighty or cami and shorts, so one set covers several looks.",
          "Pyjama sets: the most comfortable for travel and everyday nights after the wedding.",
        ],
      },
      {
        h: "Satin or cotton?",
        p: [
          "Satin looks and feels special and is the classic choice for the wedding night. Cotton-blend jersey breathes better on hot nights. Most brides pack both.",
        ],
      },
      {
        h: "Colours",
        p: [
          "Maroon, wine and ruby are the traditional bridal colours in Pakistan. Black, ivory and purple are popular too. Choose what makes you feel like yourself.",
        ],
      },
      {
        h: "How many sets to pack",
        list: [
          "One special set for the wedding night",
          "One or two satin sets for the honeymoon",
          "One or two comfortable pyjama sets for travel and family visits",
        ],
      },
      {
        h: "Size and timing",
        p: [
          "Nightwear has a relaxed fit, so choose your usual dress size and check the chest and length on the size chart. Order three to four weeks before the wedding so there's time to exchange a size if you need to.",
        ],
      },
    ],
  },
  {
    slug: "first-bra-guide",
    title: "Your Daughter's First Bra: A Gentle Guide for Mothers",
    metaTitle: "First Bra for Girls: When to Buy, Sizes & Best Types",
    description:
      "When a girl needs her first bra, which type to choose (crop, beginner or training bra), how to find the size, and how to make the first shop easy.",
    excerpt:
      "When to buy, which type to choose and how to find the size, so your daughter's first bra is comfortable and easy.",
    published: "2026-12-17",
    updated: "2026-12-17",
    readMins: 4,
    image: "/products/lingerie-photos/bralette-white-cotton.jpg",
    related: ["beginner-bras", "cotton-bras", "wire-free-bras"],
    sections: [
      {
        h: "When does a girl need her first bra?",
        p: [
          "Usually when she starts to develop, or when she'd simply like more coverage under a school uniform or light kameez. For most girls that's somewhere between 9 and 14, but every girl is different. Let her comfort and confidence lead.",
        ],
      },
      {
        h: "Which type to choose",
        list: [
          "Crop bra: a pull-on cotton crop top with wide straps. No hooks, no sizes to worry about. The easiest first step.",
          "Beginner (training) bra: soft cotton cups, wire-free, with a band size. A little more shape and support.",
          "Sports bralette: a soft pull-on style for games, PE and play.",
          "Avoid underwires and heavy padding at first: they aren't needed and can feel uncomfortable.",
        ],
      },
      {
        h: "Finding the size",
        p: [
          "Free-size crop bras fit most girls at first. For a banded beginner bra, measure snugly around the ribcage just under the bust, and use our bra size calculator. Re-measure every few months while she's growing.",
        ],
      },
      {
        h: "Making it easy",
        list: [
          "Choose soft cotton in light colours that won't show under a white school shirt.",
          "Buy two or three so one can be washed while another is worn.",
          "Shopping online avoids an awkward trip to a crowded shop.",
        ],
      },
    ],
  },
  {
    slug: "undergarments-for-summer",
    title: "Best Undergarments for Pakistani Summers",
    metaTitle: "Best Bras & Undergarments for Hot Summers in Pakistan",
    description:
      "Stay cool in Pakistan's heat: the best bra and panty fabrics, wire-free and non-padded styles, how to prevent rashes and how to care for lingerie in summer.",
    excerpt:
      "Cotton or seamless? Padded or not? How to stay cool, dry and rash-free when it's 45° outside.",
    published: "2026-12-17",
    updated: "2026-12-17",
    readMins: 4,
    image: "/products/lingerie-photos/bra-green-cotton.jpg",
    related: ["cotton-bras", "non-padded-bras", "wire-free-bras", "seamless-lingerie", "pyjama-sets"],
    sections: [
      {
        h: "Choose fabrics that breathe",
        p: [
          "Cotton absorbs sweat and lets air through, which is why it's the summer favourite in Pakistan. Smooth, cool-touch seamless fabrics also work well because there are no thick seams or elastic to rub. Avoid thick foam and heavy lace on the hottest days.",
        ],
      },
      {
        h: "The best bras for summer",
        list: [
          "Non-padded cotton bras: the lightest and coolest.",
          "Wire-free bras and bralettes: nothing metal to heat up or dig in.",
          "Thin moulded T-shirt bras: for fitted outfits where you need a smooth look.",
          "Keep push-up and heavily padded bras for short events.",
        ],
      },
      {
        h: "Panties and shapewear",
        list: [
          "Choose a cotton-lined gusset for everyday wear.",
          "Seamless briefs don't leave elastic marks in the heat.",
          "A thigh-length shaper stops thighs rubbing under shalwar and dresses.",
        ],
      },
      {
        h: "Preventing rashes",
        list: [
          "Change out of sweaty undergarments as soon as you can.",
          "Make sure the band isn't too tight: a band that digs in traps sweat.",
          "Dry lingerie fully before wearing it; damp fabric causes irritation.",
        ],
      },
      {
        h: "Summer care",
        p: [
          "Wash bras after one or two wears in summer and dry them in the shade. Strong sun fades colours and breaks down elastic.",
        ],
      },
      {
        h: "Sleeping cool",
        p: [
          "Soft cotton-blend pyjama sets are cooler than satin on hot nights. Keep satin nighties for cooler evenings and special occasions.",
        ],
      },
    ],
  },
  {
    slug: "bra-ka-size-kaise-maloom-karein",
    lang: "ur-Latn",
    title: "Bra ka Size Kaise Maloom Karein? Ghar Par Asaan Tareeqa",
    metaTitle: "Bra ka Size Kaise Maloom Karein? Asaan Tareeqa",
    description:
      "Ghar par inch tape se bra ka sahi size maloom karein: do naap, cup ka chart, 32B aur 36B ka matlab, aur kaise pata chale ke size sahi hai.",
    excerpt: "Darzi wala inch tape aur do minute kaafi hain. Yeh raha naap lene ka tareeqa, cup ka chart aur sahi fitting ki pehchan.",
    published: "2026-12-20",
    updated: "2026-12-20",
    readMins: 4,
    image: "/products/lingerie-photos/bra-blue-lace-hanger.jpg",
    related: ["bras", "non-padded-bras", "cotton-bras", "plus-size-lingerie"],
    sections: [
      {
        h: "Aap ko kya chahiye",
        p: [
          "Darzi wala naram inch tape aur aik aaina. Naap lete waqt foam wali bra na pehnein, warna naap ghalat aata hai. Baghair foam wali bra theek hai.",
        ],
      },
      {
        h: "Step 1: Chhati ke neeche ka naap (band)",
        p: [
          "Tape ko chhati ke bilkul neeche lapetein, jahan bra ki patti aati hai. Tape charon taraf seedhi ho aur jism se lagi ho. Saans bahar nikaal kar number likh lein.",
          "Number ko qareebi poore inch tak le aayein. Agar woh 31, 33 ya 35 jaisa ho to aik barha dein: 33 ka band 34 hoga. Agar 32, 34 ya 36 ho to wohi rehne dein.",
        ],
      },
      {
        h: "Step 2: Chhati ka naap (bust)",
        p: [
          "Ab tape ko chhati ke sab se ubhre hue hisse par rakhein aur dheela naap lein. Tape ko kheenchein nahi, aur peeche se bhi seedha rakhein.",
        ],
      },
      {
        h: "Step 3: Cup nikalein",
        p: [
          "Bust ke naap mein se band ka size minus karein. Jitne inch ka farq ho, wohi aap ka cup hai:",
        ],
        table: {
          head: ["Farq", "Cup"],
          rows: [
            ["1 inch ya kam", "A"],
            ["2 inch", "B"],
            ["3 inch", "C"],
            ["4 inch", "D"],
            ["5 inch", "DD"],
          ],
        },
      },
      {
        h: "Aik misaal",
        p: [
          "Chhati ke neeche ka naap 33 inch hai, to band 34 hua. Chhati ka naap 36 inch hai. 36 minus 34, yani 2 inch ka farq: B cup. Aap ka size 34B hai.",
          "Khud hisaab nahi karna? Hamare bra size calculator mein dono naap likhein, size samne aa jaye ga.",
        ],
      },
      {
        h: "32B aur 36B ka matlab kya hai?",
        p: [
          "Number band ka size hai aur harf cup ka. 36B ka matlab hai band 36 aur cup B, yani chhati ka naap band se 2 inch zyada hai.",
          "Kuch bra par 36/80 ya 80B likha hota hai. 80 European number hai aur 36 ke barabar hai. Isi tarah 70 barabar 32, 75 barabar 34, 85 barabar 38, 90 barabar 40 aur 95 barabar 42.",
        ],
      },
      {
        h: "Size sahi hai ya nahi? Aise check karein",
        list: [
          "Band peeche se seedha rahe, oopar na charhe. Us ke neeche do ungliyan aani chahiye, us se zyada nahi.",
          "Cup ke oopar ya side se kuch bahar na nikle.",
          "Cup mein jhurriyan ya khali jagah na ho.",
          "Strap kandhon mein na chubhe aur baar baar na gire.",
        ],
      },
      {
        h: "Agar band tight ho ya dheela ho",
        p: [
          "Band tight hai magar cup theek hai, to aik band bara aur aik cup chota lein: 34C ki jagah 36B. Band dheela hai magar cup theek hai, to aik band chota aur aik cup bara lein: 34C ki jagah 32D.",
          "Phir bhi samajh na aaye to apne dono naap hamein WhatsApp par bhej dein, hum size bata dein ge.",
        ],
      },
    ],
  },
  {
    slug: "bra-sizes-in-pakistan",
    title: "Bra Sizes in Pakistan: What 32B, 36B and 36/80 Mean",
    metaTitle: "Bra Sizes in Pakistan: 32B, 36B & 36/80 Explained",
    description:
      "What the number and the letter in a bra size mean, how 36 and 80 are the same band, a size chart in inches, and what to ask for at the shop.",
    excerpt: "The number, the letter and that second number on the label, explained, with a chart you can check yourself against.",
    published: "2026-12-20",
    updated: "2026-12-20",
    readMins: 4,
    image: "/products/lingerie-photos/bra-blue-lace-detail.jpg",
    related: ["bras", "plus-size-lingerie", "full-coverage-bras", "non-padded-bras"],
    sections: [
      {
        h: "The number is the band, the letter is the cup",
        p: [
          "In 36B, 36 is the band: how big the bra is around your ribs, just under the bust. B is the cup: how much bigger your bust is than your band. Each inch of difference is one letter, so 1 inch is A, 2 inches is B, 3 inches is C and 4 inches is D.",
          "That's why 'I wear a 36' is only half a size. Two women with a 36 band can need a B and a D.",
        ],
      },
      {
        h: "What does 36/80 mean?",
        p: [
          "Many labels print two numbers, such as 36/80 or 40/90. They are the same band in two systems. 36 is the number used in Pakistan, the UK and the US, and 80 is the European one.",
        ],
        table: {
          head: ["Band here", "European band"],
          rows: [
            ["32", "70"],
            ["34", "75"],
            ["36", "80"],
            ["38", "85"],
            ["40", "90"],
            ["42", "95"],
          ],
        },
      },
      {
        h: "Size chart for a B cup, in inches",
        p: [
          "Measure snugly under the bust and loosely across the fullest part. If your second number is an inch bigger than shown, go up to a C cup; an inch smaller, down to an A.",
        ],
        table: {
          head: ["Size", "Under the bust", "Across the bust"],
          rows: [
            ["32B", "31–32", "34"],
            ["34B", "33–34", "36"],
            ["36B", "35–36", "38"],
            ["38B", "37–38", "40"],
            ["40B", "39–40", "42"],
            ["42B", "41–42", "44"],
          ],
        },
      },
      {
        h: "When the shop has no cup size",
        p: [
          "Plenty of shops ask only for a number: '34 or 36?' That tells them the band and leaves the cup to luck. Ask which cup it is, and check the label yourself.",
          "Letter sizes such as M or XL, and free size, are fine for stretchy pieces like bralettes and crop bras. For a hooked bra with shaped cups, a band and cup size fits far better.",
        ],
      },
      {
        h: "If your size is sold out",
        p: [
          "Try a sister size, which has the same cup volume on a different band. One band up and one cup down, or one band down and one cup up: a 34C, a 36B and a 32D all hold the same amount. Go up a band only if your usual one feels a bit tight.",
        ],
      },
      {
        h: "Is 40 or 42 a big size?",
        p: [
          "It's a bigger band, and a very common one. What changes is what you should look for: a wide band with three hooks or more, broad straps and cups that cover the whole bust.",
        ],
      },
    ],
  },
  {
    slug: "best-bra-for-heavy-breasts",
    title: "Best Bra for Heavy Breasts: What to Look For",
    metaTitle: "Best Bra for Heavy Breasts in Pakistan: What to Check",
    description:
      "A heavy bust needs a firm band, wide straps and full cups. Which bra types work, padded or not, what to wear for exercise, and mistakes to avoid.",
    excerpt: "Sore shoulders and a band that rides up usually mean the wrong size, not the wrong body. Here's what to change.",
    published: "2026-12-20",
    updated: "2026-12-20",
    readMins: 4,
    image: "/products/lingerie-photos/bra-black-lace.jpg",
    related: ["plus-size-lingerie", "minimiser-bras", "full-coverage-bras", "sports-bras", "front-open-bras"],
    sections: [
      {
        h: "The short answer",
        p: [
          "Look for a full-coverage or minimiser bra in your true band and cup size, with a wide, firm band and broad straps. The band should do most of the work. If your shoulders hurt, the band is probably too loose and the straps are carrying everything.",
        ],
      },
      {
        h: "What to look for",
        list: [
          "A band that sits level and feels firm on the loosest hook.",
          "Three or more rows of hooks, or a deep band under the cups.",
          "Straps about two fingers wide that don't stretch much.",
          "Cups that cover the whole bust, with nothing spilling at the top or the sides.",
          "High sides, if you want a smoother line under the arm.",
        ],
      },
      {
        h: "Types that work well",
        items: [
          { name: "Minimiser", text: "Spreads the bust instead of pushing it forward, so shirts button flat.", img: "/products/rc/full-support-minimiser-bra/black-1.jpg", alt: "Black minimiser bra with wide straps", href: "/shop/minimiser-bras" },
          { name: "Full coverage", text: "Holds everything in one place all day, and works with or without lace.", img: "/products/rc/geometric-lace-bra/black-1.jpg", alt: "Black full-coverage bra in geometric lace", href: "/shop/full-coverage-bras" },
          { name: "Sports bra", text: "For walks and the gym. Choose a wide band and wide straps, and fasten it snugly.", img: "/products/rc/front-zip-sports-bra/pink-1.jpg", alt: "Pink sports bra with a zip at the front", href: "/shop/sports-bras" },
          { name: "Front-open", text: "No reaching behind your back, which helps if your shoulders are already sore.", img: "/products/rc/front-button-cotton-bra/pink-1.jpg", alt: "Pink cotton bra with buttons at the front", href: "/shop/front-open-bras" },
        ],
      },
      {
        h: "Padded or not?",
        p: [
          "You don't need foam for shape. A non-padded bra with seamed cups lifts well, is cooler and adds no bulk. If you want a smooth line under thin shirts, choose thin moulded cups and skip push-up padding.",
        ],
      },
      {
        h: "Mistakes to avoid",
        list: [
          "Buying a bigger band to get a bigger cup. A 40B has a looser band, not the cup you need.",
          "Wearing a free-size stretch bra all day. It's fine at home, but it can't hold much weight.",
          "Keeping a bra after the elastic has gone. If you're on the tightest hook and it still rides up, replace it.",
        ],
      },
      {
        h: "If you can't find your size",
        p: [
          "Our big size page shows every larger size we have today. If yours isn't there, send us your two measurements on WhatsApp and we'll tell you honestly whether anything we stock will fit.",
          "Pain in the neck, back or breast that doesn't settle even in a bra that fits is worth showing to a doctor.",
        ],
      },
    ],
  },
  {
    slug: "what-to-wear-under-white-clothes",
    title: "What to Wear Under White, Lawn and Net Clothes",
    metaTitle: "What to Wear Under White & See-Through Clothes",
    description:
      "Skin tone hides under white clothes; white doesn't. Which bra, camisole, shameez and panty to wear under white lawn, chiffon, net and silk shirts.",
    excerpt: "White lawn, chiffon and net show more than you'd think. The right colour underneath fixes most of it.",
    published: "2026-12-20",
    updated: "2026-12-20",
    readMins: 3,
    image: "/products/lingerie-photos/camisoles-stack.jpg",
    related: ["camisoles-slips", "t-shirt-bras", "seamless-lingerie", "shapewear"],
    sections: [
      {
        h: "Skin tone, not white",
        p: [
          "A white bra under a white shirt shows, because it's brighter than your skin. A shade close to your own skin disappears. It doesn't have to match exactly: a little darker is better than a little lighter.",
          "Black, red and bright colours are for dark or thick fabrics.",
        ],
      },
      {
        h: "What to wear under each fabric",
        items: [
          { name: "White or light lawn", text: "A smooth skin-tone T-shirt bra. Lace and seams leave marks under thin lawn.", img: "/products/rc/everyday-moulded-bra/skin-1.jpg", alt: "Skin-colour moulded T-shirt bra", href: "/shop/t-shirt-bras" },
          { name: "Chiffon and net", text: "A skin-tone camisole or a shameez over the bra, so straps and hooks don't show.", img: "/products/rc/cotton-camisole/skin-1.jpg", alt: "Skin-colour cotton camisole", href: "/shop/camisoles-slips" },
          { name: "Silk and other clingy shirts", text: "Pieces with flat edges and no thick elastic. Anything with a seam will show.", img: "/products/rc/seamless-pull-on-bra/skin-1.jpg", alt: "Skin-colour pull-on bra with wide straps", href: "/shop/seamless-lingerie" },
          { name: "Fitted maxis and sarees", text: "A skin-tone shaper, which smooths the line from waist to thigh.", img: "/products/rc/thigh-length-body-shaper/skin-1.jpg", alt: "Skin-colour thigh-length body shaper", href: "/shop/shapewear" },
        ],
      },
      {
        h: "Under white trousers and shalwar",
        p: [
          "The same rule holds: skin-tone panties with flat edges. White cotton panties show under thin white trousers, and so does a printed pair.",
        ],
      },
      {
        h: "A ten-second check",
        list: [
          "Stand with a window behind you. Indoor light hides what sunlight shows.",
          "Take a photo with the flash on if you're dressing for a wedding.",
          "Raise your arms and bend once, to see whether the neckline or the straps move.",
        ],
      },
    ],
  },
  {
    slug: "silk-satin-cotton-nightwear",
    title: "Silk, Satin, Velvet or Cotton? Choosing Nightwear Fabric",
    metaTitle: "Silk, Satin or Cotton Nightwear? How to Choose",
    description:
      "The difference between silk and satin, which nightwear fabric is coolest in summer and warmest in winter, and how to wash each one.",
    excerpt: "Silk and satin aren't the same thing, and neither is best in June. A short guide to what you're really buying.",
    published: "2026-12-20",
    updated: "2026-12-20",
    readMins: 4,
    image: "/products/lingerie-photos/satin-pj-ivory.jpg",
    related: ["satin-nightwear", "winter-night-suits", "pyjama-sets", "nighties", "nightwear"],
    sections: [
      {
        h: "Quick answer",
        table: {
          head: ["Fabric", "Best for", "Washing"],
          rows: [
            ["Cotton and jersey", "Every night, hot weather", "Easy, machine or hand"],
            ["Satin", "Weddings, gifts, mild evenings", "Cool water, dry in shade"],
            ["Velvet", "Winter", "Cool water, inside out"],
            ["Pure silk", "Special pieces", "Hand wash or dry clean"],
          ],
        },
      },
      {
        h: "Silk or satin: what's the difference?",
        p: [
          "Silk is a fibre made by silkworms. Satin is a weave, a way of making fabric with one smooth, shiny side. Satin can be woven from silk, but most satin nightwear in Pakistan is polyester, even when the shop calls it silk.",
          "The price tells you. A whole night suit in pure silk costs many times more than a satin one. If it's a few thousand rupees, it's satin. There's nothing wrong with that: satin looks the same, is stronger and washes more easily. You should just know which one you're paying for. Ours is satin, and each product page says so.",
        ],
      },
      {
        h: "How they look",
        items: [
          { name: "Satin", text: "Smooth and glossy, and it slides over the skin.", img: "/products/rc/satin-4-piece-night-set/black-2.jpg", alt: "Black satin night set with a robe", href: "/shop/satin-nightwear" },
          { name: "Jersey", text: "Soft and stretchy, like a good T-shirt.", img: "/products/rc/printed-jersey-pyjama-set/grey-6.jpg", alt: "Grey printed jersey pyjama set", href: "/shop/pyjama-sets" },
          { name: "Cotton", text: "Light and breathable. It creases, and gets softer with every wash.", img: "/products/rc/piped-cotton-pyjama-set/red-6.jpg", alt: "Red cotton pyjama set with piping", href: "/shop/pyjama-sets" },
          { name: "Velvet", text: "Thick and warm, with a soft pile.", img: "/products/rc/velvet-lace-yoke-pyjama-set-with-robe/ruby-4.jpg", alt: "Ruby velvet pyjama set with a robe", href: "/shop/winter-night-suits" },
        ],
      },
      {
        h: "Summer and winter",
        p: [
          "On a hot night cotton wins, because it soaks up sweat and lets air through. Polyester satin feels cool when you first put it on, then holds warmth, so it suits an air-conditioned room or a mild evening.",
          "In winter, long sleeves and a closed neck matter as much as the fabric. Velvet is the warmest. Jersey with a camisole underneath comes close and is easier to wash.",
        ],
      },
      {
        h: "Washing satin so it stays shiny",
        list: [
          "Turn it inside out and wash it in cool water with mild detergent.",
          "Don't wring it. Press the water out in a towel.",
          "Dry it in the shade. Strong sun dulls the colour.",
          "Iron on the lowest setting, on the inside, while it's still slightly damp.",
        ],
      },
    ],
  },
  {
    slug: "nightwear-gift-for-wife",
    title: "A Nightwear Gift for Your Wife: How to Choose",
    metaTitle: "Nightwear Gift for Wife in Pakistan: How to Choose",
    description:
      "Buying a nightwear gift for your wife? How to get the size, colour and fabric right without asking her, what sets cost, and when to order.",
    excerpt: "Getting the size and colour right without spoiling the surprise is easier than it sounds.",
    published: "2026-12-20",
    updated: "2026-12-20",
    readMins: 3,
    image: "/editorial/satin-set.jpg",
    related: ["nighties", "satin-nightwear", "pyjama-sets", "winter-night-suits", "nightwear"],
    sections: [
      {
        h: "Start with what she already wears",
        p: [
          "Look at what she sleeps in now. If it's always a loose T-shirt and trousers, a soft pyjama set will get worn and a lace nighty may stay in the drawer. If she likes dressing up, a satin set with a robe is the safer surprise.",
        ],
      },
      {
        h: "Getting the size right",
        p: [
          "Check the label on a nighty or kameez she wears often. Nightwear is cut loose, so you don't need to be exact, and free-size sets remove most of the guessing. Between two sizes, take the bigger one.",
          "Don't buy a bra as a surprise unless you know her band and cup size. It's the one piece that really has to fit.",
        ],
      },
      {
        h: "Ideas that suit most people",
        items: [
          { name: "Satin nighty with a robe", text: "Looks special, and the robe makes it practical around the house.", img: "/products/rc/black-satin-slip-and-robe-set/black-5.jpg", alt: "Black satin nighty with a matching robe", href: "/shop/nighties" },
          { name: "Four-piece set", text: "Robe, long nighty, cami and shorts: several outfits in one box.", img: "/products/rc/satin-4-piece-night-set/black-2.jpg", alt: "Black satin night set with a robe", href: "/shop/satin-nightwear" },
          { name: "Satin pyjamas", text: "Smart enough for guests, comfortable enough for every night.", img: "/products/rc/piped-satin-pyjama-set/black-5.jpg", alt: "Black satin night suit with white piping", href: "/shop/pyjama-sets" },
          { name: "Velvet for winter", text: "The warm one, with a long robe.", img: "/products/rc/velvet-lace-yoke-pyjama-set-with-robe/ruby-4.jpg", alt: "Ruby velvet pyjama set with a robe", href: "/shop/winter-night-suits" },
        ],
      },
      {
        h: "What it costs",
        p: [
          "The lowest price today for each kind at Ruby Choice:",
        ],
        prices: ["pyjama-sets", "winter-night-suits", "nighties", "satin-nightwear"],
      },
      {
        h: "Colour",
        p: [
          "Black and maroon are hard to get wrong. If she wears soft colours in the day, go for pink or purple. When in doubt, pick the colour of something she wore more than once this month.",
        ],
      },
      {
        h: "When to order",
        p: [
          "Orders leave within one or two working days and usually take two to four more to arrive, so allow at least a week before a birthday or anniversary. You pay the rider in cash, so make sure you're the one at the door.",
          "If the size is wrong, she can exchange it within 7 days, unworn and with the tags still on. Keep the packaging.",
        ],
      },
    ],
  },
];

/** Every picture in a guide, main one first (sitemap). */
export function guideImages(g: Guide): string[] {
  return [...new Set([g.image, ...g.sections.flatMap((s) => s.items?.map((i) => i.img) ?? [])])];
}

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}
