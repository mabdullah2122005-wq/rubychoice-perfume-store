/**
 * PREVIEW-ONLY placeholder reviews (made up, not from real customers).
 *
 * They exist so the owner can see how the homepage looks with reviews while
 * the store is still closed. `SampleReviews` renders them ONLY when the store
 * is closed (COMING_SOON / MAINTENANCE) AND the viewer is signed in as owner
 * or staff. Customers never receive them, not even in the page data, and
 * they disappear by themselves the moment the store goes LIVE (or its launch
 * time passes). Real reviews come from the Review table, never from here.
 * Do not show these to customers.
 */
export type SampleReview = {
  name: string;
  city: string;
  rating: number;
  title: string;
  body: string;
  product: { slug: string; name: string };
};

export const sampleReviews: SampleReview[] = [
  {
    name: "Ayesha K.",
    city: "Lahore",
    rating: 5,
    title: "Finally a bra that fits",
    body: "I used the size calculator and ordered 34C. It fits perfectly, no gaps and the straps stay in place all day.",
    product: { slug: "cloud-seamless-padded-bra", name: "Cloud Seamless Padded Bra" },
  },
  {
    name: "Sana M.",
    city: "Karachi",
    rating: 5,
    title: "So soft and cool",
    body: "The satin is smooth and does not feel hot at night. The colour is exactly like the photos.",
    product: { slug: "satin-pyjama-set", name: "Satin Pyjama Set" },
  },
  {
    name: "Hira A.",
    city: "Islamabad",
    rating: 5,
    title: "Packing was totally plain",
    body: "The parcel had no name or picture on it, which I really liked. Paid cash when it arrived.",
    product: { slug: "lace-trim-bikini-panty", name: "Lace Trim Bikini Panty" },
  },
  {
    name: "Maham R.",
    city: "Faisalabad",
    rating: 5,
    title: "Perfect for my trousseau",
    body: "Bought this for my wedding. The lace is beautiful and it came in a lovely pouch inside a plain box.",
    product: { slug: "ruby-bridal-lace-set", name: "Ruby Bridal Lace Set" },
  },
  {
    name: "Fatima S.",
    city: "Rawalpindi",
    rating: 4,
    title: "Great everyday bra",
    body: "Very comfortable under kurtas. The band felt a little tight on the first hook but fine after a wash.",
    product: { slug: "everyday-cotton-tshirt-bra", name: "Everyday Cotton T-Shirt Bra" },
  },
  {
    name: "Zara H.",
    city: "Multan",
    rating: 5,
    title: "Easy size exchange",
    body: "My first order was one size too small. They exchanged it quickly on WhatsApp without any fuss.",
    product: { slug: "plunge-push-up-bra", name: "Plunge Push-Up Bra" },
  },
  {
    name: "Noor F.",
    city: "Peshawar",
    rating: 5,
    title: "Feels expensive",
    body: "The robe is long, heavy satin and the collar looks so elegant. I gifted one to my sister too.",
    product: { slug: "satin-wrap-robe", name: "Satin Wrap Robe" },
  },
  {
    name: "Iqra B.",
    city: "Lahore",
    rating: 5,
    title: "Smooth under lawn",
    body: "No lines at all under my lawn suits. It holds in nicely but I can still breathe and sit comfortably.",
    product: { slug: "tummy-control-high-waist-shaper", name: "Tummy Control High-Waist Shaper" },
  },
];
