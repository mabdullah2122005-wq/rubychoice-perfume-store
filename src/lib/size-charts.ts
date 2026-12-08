// Size charts + the bra size calculation. Pure data/functions, safe on the
// client. Inches are the main unit; every cm value is converted from the SAME
// boundaries, so the charts and the calculator always agree.
//
// Bra method (the common one in Pakistan and India):
//   band = underbust rounded to the nearest whole inch; if odd, go up one.
//   cup  = bust − band, rounded: 1 in = A, 2 = B, 3 = C, 4 = D, 5 = DD.
// Every range below is written so that each measurement falls in exactly one
// size (no overlaps).

/** Bands and cups we make (sizes 30A–44DD). */
export const BANDS = [30, 32, 34, 36, 38, 40, 42, 44] as const;
export const CUPS = ["A", "B", "C", "D", "DD"] as const;
const MIN_BAND = 30;
const MAX_BAND = 44;
const MAX_STEPS = CUPS.length; // DD = 5 inches over the band

/** Cup letter for a number of inches over the band (0 = AA … 7 = F). */
function cupName(steps: number): string {
  return ["AA", "A", "B", "C", "D", "DD", "E", "F", "G"][Math.max(0, steps)] ?? "G";
}

/** inches → whole cm */
export const toCm = (inches: number) => Math.round(inches * 2.54);

/**
 * Underbust that gives each band, as whole inches (after rounding to the
 * nearest inch) and as cm. Band 34 = underbust 33–34 in = 83–87 cm.
 */
export const braBands = BANDS.map((band) => ({
  band,
  underbustIn: `${band - 1}–${band}`,
  underbustCm: `${Math.ceil((band - 1.5) * 2.54)}–${Math.floor((band + 0.5) * 2.54)}`,
}));

/** Bust measurement (inches) that gives `band` + `cup`: band + 1 in per cup. */
export function bustFor(band: number, cupIndex: number): number {
  return band + cupIndex + 1;
}

/**
 * S–4XL body chart (inches + cm). Ranges never overlap: measure, round to the
 * nearest whole inch, and if you are between two sizes pick the bigger one.
 * cm columns use the same half-inch boundaries.
 */
export const letterSizes = [
  { size: "S",   bustIn: "32–34", bustCm: "80–87",   waistIn: "26–28", waistCm: "65–72",   hipIn: "35–37", hipCm: "88–95",   band: "30–32" },
  { size: "M",   bustIn: "35–36", bustCm: "88–92",   waistIn: "29–30", waistCm: "73–77",   hipIn: "38–39", hipCm: "96–100",  band: "34" },
  { size: "L",   bustIn: "37–38", bustCm: "93–97",   waistIn: "31–32", waistCm: "78–82",   hipIn: "40–41", hipCm: "101–105", band: "36" },
  { size: "XL",  bustIn: "39–40", bustCm: "98–102",  waistIn: "33–35", waistCm: "83–90",   hipIn: "42–44", hipCm: "106–113", band: "38" },
  { size: "XXL", bustIn: "41–43", bustCm: "103–110", waistIn: "36–38", waistCm: "91–97",   hipIn: "45–47", hipCm: "114–120", band: "40" },
  { size: "3XL", bustIn: "44–46", bustCm: "111–118", waistIn: "39–41", waistCm: "98–105",  hipIn: "48–50", hipCm: "121–128", band: "42" },
  { size: "4XL", bustIn: "47–49", bustCm: "119–125", waistIn: "42–44", waistCm: "106–113", hipIn: "51–53", hipCm: "129–135", band: "44" },
];

/** Panty size that comes with each bra band in our sets (same as the `band` column above). */
export const setPantyByBand: Record<number, string> = {
  30: "S", 32: "S", 34: "M", 36: "L", 38: "XL", 40: "XXL", 42: "3XL", 44: "4XL",
};

export type BraResult =
  | {
      ok: true;
      /** The size to order (always one we make, 30A–44DD). */
      size: string;
      band: number;
      cup: string;
      /** What the plain maths gave, e.g. "34E" (may be outside our range). */
      calculated: string;
      calcBand: number;
      calcCup: string;
      /** Measurements in inches. */
      underIn: number;
      bustIn: number;
      /** Why `size` differs from `calculated`, in plain words. */
      note?: string;
      /** Same cup size, one band bigger (for a tight band). */
      sisterUp?: string;
      /** Same cup size, one band smaller (for a loose band). */
      sisterDown?: string;
    }
  | { ok: false; message: string };

/**
 * Band + cup from two measurements (inches or cm). Sizes we don't make are
 * moved to the nearest size we do make that holds the same cup volume
 * (one band up = one cup down), with a note explaining why.
 */
export function calculateBraSize(underbust: number, bust: number, unit: "in" | "cm"): BraResult {
  const u = unit === "cm" ? underbust / 2.54 : underbust;
  const b = unit === "cm" ? bust / 2.54 : bust;
  if (!(u > 0) || !(b > 0)) return { ok: false, message: "Please enter both measurements." };
  if (u < 24 || u > 50) {
    return { ok: false, message: "That underbust number looks unusual. Please measure again, snugly, right under your bust." };
  }
  if (b <= u) {
    return { ok: false, message: "Your bust should be bigger than your underbust. Measure across the fullest part of your bust." };
  }

  let calcBand = Math.round(u);
  if (calcBand % 2 === 1) calcBand += 1;
  const steps = Math.round(b - calcBand); // inches over the band = cup steps
  const calcCup = cupName(steps);
  const calculated = `${calcBand}${calcCup}`;

  // Move to a size we make, keeping the cup volume (band +2 ↔ cup −1).
  let band = calcBand;
  let s = Math.max(0, steps);
  while (band < MIN_BAND) {
    band += 2;
    s -= 1;
  }
  while (s > MAX_STEPS) {
    band += 2;
    s -= 1;
  }
  if (band > MAX_BAND) {
    return {
      ok: false,
      message: `Your measurements work out as ${calculated}, which is outside the sizes we make right now (30A to 44DD). Message us on WhatsApp and we'll help you find a good fit.`,
    };
  }

  let note: string | undefined;
  if (band !== calcBand) {
    const why = calcBand < MIN_BAND ? "Our smallest band is 30" : "Our biggest cup is DD";
    note = `Your measurements work out as ${calculated}. ${why}, so choose ${band}${cupName(Math.max(1, s))}: it holds the same cup size on a slightly bigger band. Wear it on the tightest hook.`;
  }
  if (s < 1) {
    s = 1;
    note = `Your measurements work out as ${calculated}. Our smallest cup is A, so choose ${band}A. A padded bra or a bralette will give the neatest fit.`;
  }

  const cup = CUPS[s - 1];
  const sisterUp = band + 2 <= MAX_BAND && s - 1 >= 1 ? `${band + 2}${CUPS[s - 2]}` : undefined;
  const sisterDown = band - 2 >= MIN_BAND && s + 1 <= MAX_STEPS ? `${band - 2}${CUPS[s]}` : undefined;

  return { ok: true, size: `${band}${cup}`, band, cup, calculated, calcBand, calcCup, underIn: u, bustIn: b, note, sisterUp, sisterDown };
}

/** Which chart to show for a product, based on how it is sized. */
export function chartKind(sizes: string[]): "bra" | "letter" | "none" {
  if (sizes.some((s) => /^\d{2}[A-Z]+$/.test(s))) return "bra";
  if (sizes.some((s) => /^(\d?X{0,2}[SML]|XXL|\dXL)$/.test(s))) return "letter";
  return "none";
}
