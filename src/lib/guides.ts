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
    related: ["padded-bras", "non-padded-bras", "cotton-bras", "push-up-bras"],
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
    related: ["bridal-lingerie", "bra-panty-sets", "nightwear", "shapewear"],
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
    related: ["bras", "push-up-bras", "sports-bras", "maternity-nursing-bras"],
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
];

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}
