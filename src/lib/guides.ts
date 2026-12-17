// Fit & style guides — long-form articles that answer what shoppers search
// for ("how to measure bra size", "padded vs non padded bra"…). Each one
// links into the matching shop collections.

export type GuideSection = { h: string; p?: string[]; list?: string[] };

export type Guide = {
  slug: string;
  title: string; // H1
  metaTitle: string;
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
      {
        h: "Privacy",
        p: [
          "Many brides prefer to shop quietly. We ship in plain, unbranded packaging with no product names on the outside, and you can pay with Cash on Delivery.",
        ],
      },
    ],
  },
  {
    slug: "types-of-bras",
    title: "Types of Bras: A Simple Guide to Every Style",
    metaTitle: "Types of Bras: 10 Styles Every Woman Should Know",
    description:
      "T-shirt, push-up, full coverage, bralette, sports, nursing, front-open and more. Learn every bra type, what it's for, and what to wear it with.",
    excerpt:
      "Ten bra styles, explained in plain words: what each one does, who it suits, and what to wear it with.",
    published: "2026-12-06",
    updated: "2026-12-06",
    readMins: 6,
    image: "/products/lingerie-photos/bra-black-lace.jpg",
    related: ["t-shirt-bras", "push-up-bras", "full-coverage-bras", "bralettes", "sports-bras", "minimiser-bras", "front-open-bras", "maternity-nursing-bras"],
    sections: [
      {
        h: "1. T-shirt bra",
        p: ["Smooth, lightly padded moulded cups with no seams. Invisible under fitted kurtas and T-shirts. The best all-rounder."],
      },
      {
        h: "2. Push-up bra",
        p: ["Padding is thicker at the bottom of the cup to lift and bring the bust together. Good for deep necklines and special occasions."],
      },
      {
        h: "3. Full-coverage bra",
        p: ["Cups cover the whole breast. Very supportive and comfortable for fuller busts and long days."],
      },
      {
        h: "4. Non-padded cotton bra",
        p: ["Soft, breathable fabric cups without foam. Perfect for summer, home and everyday comfort."],
      },
      {
        h: "5. Bralette",
        p: ["A soft, wire-free bra, often in lace. Light support and very comfortable, ideal for smaller cups or lounging."],
      },
      {
        h: "6. Sports bra",
        p: ["Holds the bust firmly to reduce movement during exercise. Look for wide straps and moisture-wicking fabric."],
      },
      {
        h: "7. Nursing and maternity bra",
        p: ["Stretchy, wire-free cups with clips that open for breastfeeding. Comfortable through pregnancy as your size changes."],
      },
      {
        h: "8. Front-open bra",
        p: ["Fastens at the front, which is easier for women with shoulder pain or limited movement, and often gives a smoother back."],
      },
      {
        h: "9. Minimiser bra",
        p: ["Spreads and shapes the bust so it looks up to an inch smaller under clothes. Good for button-up shirts."],
      },
      {
        h: "10. Strapless and multiway bra",
        p: ["Removable straps that can be worn several ways, or not at all. Useful for wide-neck blouses and formal wear."],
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
    title: "Bra Price in Pakistan: What Changes the Price and What to Pay",
    metaTitle: "Bra Price in Pakistan 2026: What to Pay & What to Check",
    description:
      "What decides a bra's price in Pakistan (fabric, padding, wire, lace, fit) and what to check so a cheap bra doesn't cost you more. Real Ruby Choice prices.",
    excerpt:
      "Why one bra costs Rs 800 and another Rs 3,000, what's worth paying for, and how to check quality before you buy.",
    published: "2026-12-17",
    updated: "2026-12-17",
    readMins: 5,
    image: "/products/lingerie-photos/bras-rail.jpg",
    related: ["bras", "cotton-bras", "padded-bras", "wire-free-bras", "beginner-bras"],
    sections: [
      {
        h: "Quick answer",
        p: [
          "At Ruby Choice, simple cotton crop bras and first bras start under Rs 1,000. Everyday padded, T-shirt, lace and underwired bras mostly cost Rs 1,100 to Rs 1,900, and sports bras and seamless bralettes cost up to about Rs 3,200. Every price is shown on the product page, and delivery is free on orders over Rs 3,000.",
        ],
      },
      {
        h: "What makes one bra cost more than another",
        list: [
          "Fabric: soft cotton and smooth microfibre cost more than thin polyester, but they breathe and last longer.",
          "Padding: moulded and push-up cups need shaped foam, so they cost more than unlined cups.",
          "Underwire: wired bras need channels and a properly curved wire.",
          "Lace and embroidery: good stretch lace is soft against the skin; cheap lace scratches.",
          "Sizes: a bra made in real band and cup sizes costs more to produce than a 'free size' one.",
          "Sports features: firm bands, mesh panels and zips add cost.",
        ],
      },
      {
        h: "Is a cheap bra worth it?",
        p: [
          "A bra that doesn't fit costs more in the end: it digs in, rides up, loses shape after a few washes and gets replaced. Paying a little more for the right size and a good fabric usually means one bra lasts six to twelve months of regular wear.",
        ],
      },
      {
        h: "What to check before you buy",
        list: [
          "Band and cup sizes, not just 'small/medium/large', unless it's a bralette or crop bra.",
          "Fabric content, especially if you have sensitive skin or live somewhere hot.",
          "Padding type and whether it has a wire.",
          "An exchange policy, in case the size is wrong.",
          "Clear photos from more than one angle.",
        ],
      },
      {
        h: "How to save",
        list: [
          "Buy two or three everyday bras together to reach free delivery.",
          "Know your size first with our bra size calculator, so you don't pay for an exchange.",
          "Wash by hand and dry in the shade: the bra lasts twice as long.",
        ],
      },
    ],
  },
  {
    slug: "ladies-undergarments-guide",
    title: "Ladies Undergarments: A Simple Guide to What You Need",
    metaTitle: "Ladies Undergarments Guide: Types & What Every Woman Needs",
    description:
      "Every type of ladies' undergarment explained (bras, panties, camisoles, shapewear and nightwear), plus a simple starter wardrobe for Pakistani weather.",
    excerpt:
      "Bras, panties, camisoles, shapewear and nightwear: what each one is for, and the basics every woman's drawer needs.",
    published: "2026-12-17",
    updated: "2026-12-17",
    readMins: 5,
    image: "/products/lingerie-photos/camisoles-stack.jpg",
    related: ["bras", "panties", "camisoles-slips", "shapewear", "nightwear"],
    sections: [
      {
        h: "Bras",
        p: [
          "The undergarment most worth getting right. Everyday choices are T-shirt bras (smooth moulded cups), non-padded cotton bras (cool and light), full-coverage bras (most support) and bralettes (soft and wire-free). Keep a push-up or lace bra for occasions and a sports bra for exercise.",
        ],
      },
      {
        h: "Panties",
        p: [
          "Briefs give full coverage and stay put. Seamless panties have laser-cut edges that don't show under fitted clothes. High-waist styles smooth the tummy, and period panties have a wider, layered gusset for heavy days. Choose a cotton-lined gusset for everyday wear.",
        ],
      },
      {
        h: "Camisoles and slips",
        p: [
          "A camisole is worn over the bra and under sheer lawn, chiffon or net shirts, so nothing shows through. A skin-tone camisole works under almost every colour.",
        ],
      },
      {
        h: "Shapewear",
        p: [
          "Body shapers and high-waist shapers smooth the tummy, waist and thighs under fitted and formal outfits. Wear your true size: shapewear should feel firm, never painful.",
        ],
      },
      {
        h: "Nightwear",
        p: [
          "Cotton-blend pyjama sets and night suits for everyday nights, and satin nighties or gown sets for special occasions and the bridal trousseau.",
        ],
      },
      {
        h: "A simple starter drawer",
        list: [
          "Two T-shirt bras (skin tone and black)",
          "Two or three non-padded cotton bras for home and summer",
          "Seven to ten pairs of everyday panties",
          "One or two skin-tone camisoles",
          "One body shaper for formal outfits",
          "Two pyjama sets or night suits",
        ],
      },
      {
        h: "Buying undergarments online in Pakistan",
        p: [
          "Shopping online saves the awkwardness of a crowded shop. Ruby Choice ships every order in a plain, unbranded parcel, lets you pay in cash on delivery, and exchanges sizes within 7 days (panties only unopened, for hygiene).",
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
      {
        h: "Privacy",
        p: [
          "Every Ruby Choice parcel is plain and unbranded, with no product names on the outside, and you can pay in cash on delivery.",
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
          "Shopping online avoids an awkward trip to a crowded shop. Our parcels are plain and unbranded.",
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
];

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}
