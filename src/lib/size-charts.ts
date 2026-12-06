// Size charts + the bra size calculation. Pure data/functions, safe on the
// client. Measurements are in inches (cm shown alongside).

export const braBands = [
  { band: 30, underbustIn: "29–31", underbustCm: "74–79" },
  { band: 32, underbustIn: "31–33", underbustCm: "79–84" },
  { band: 34, underbustIn: "33–35", underbustCm: "84–89" },
  { band: 36, underbustIn: "35–37", underbustCm: "89–94" },
  { band: 38, underbustIn: "37–39", underbustCm: "94–99" },
  { band: 40, underbustIn: "39–41", underbustCm: "99–104" },
  { band: 42, underbustIn: "41–43", underbustCm: "104–109" },
  { band: 44, underbustIn: "43–45", underbustCm: "109–114" },
];

export const cupSteps = [
  { cup: "A", diffIn: "1", diffCm: "2.5" },
  { cup: "B", diffIn: "2", diffCm: "5" },
  { cup: "C", diffIn: "3", diffCm: "7.5" },
  { cup: "D", diffIn: "4", diffCm: "10" },
  { cup: "DD", diffIn: "5", diffCm: "12.5" },
];

export const letterSizes = [
  { size: "S", bustIn: "32–34", waistIn: "26–28", hipIn: "35–37", bra: "32A–34A, 32B" },
  { size: "M", bustIn: "34–36", waistIn: "28–30", hipIn: "37–39", bra: "34B–34C, 36A–36B" },
  { size: "L", bustIn: "36–38", waistIn: "30–32", hipIn: "39–41", bra: "36C–36D, 38B" },
  { size: "XL", bustIn: "38–40", waistIn: "32–35", hipIn: "41–44", bra: "38C–38D, 40B" },
  { size: "XXL", bustIn: "40–43", waistIn: "35–38", hipIn: "44–47", bra: "40C–40D, 42B" },
  { size: "3XL", bustIn: "43–46", waistIn: "38–41", hipIn: "47–50", bra: "42C–42D" },
  { size: "4XL", bustIn: "46–49", waistIn: "41–44", hipIn: "50–53", bra: "44C–44DD" },
];

/** Panty size that comes with each bra band in our sets. */
export const setPantyByBand: Record<number, string> = { 30: "S", 32: "S", 34: "M", 36: "L", 38: "XL", 40: "XXL", 42: "XXL", 44: "3XL" };

const CUPS = ["AA", "A", "B", "C", "D", "DD", "E", "F"];

export type BraResult =
  | { ok: true; band: number; cup: string; size: string; sisterUp: string; sisterDown: string }
  | { ok: false; message: string };

/**
 * Modern band-and-cup calculation: band = snug underbust rounded to the
 * nearest even inch; each inch of difference between bust and band is one
 * cup size. Inputs may be in inches or centimetres.
 */
export function calculateBraSize(underbust: number, bust: number, unit: "in" | "cm"): BraResult {
  const u = unit === "cm" ? underbust / 2.54 : underbust;
  const b = unit === "cm" ? bust / 2.54 : bust;
  if (!(u > 0) || !(b > 0)) return { ok: false, message: "Enter both measurements." };
  if (u < 24 || u > 50) return { ok: false, message: "That underbust measurement looks unusual. Please measure again, snugly, just under the bust." };
  if (b <= u) return { ok: false, message: "Your bust should measure more than your underbust. Measure across the fullest part." };

  let band = Math.round(u);
  if (band % 2 === 1) band += 1;
  band = Math.min(46, Math.max(28, band));
  const diff = Math.round(b - band);
  if (diff > CUPS.length - 1) return { ok: false, message: "Your measurements are outside our current range. Message us on WhatsApp and we'll help you find a fit." };
  const cupIndex = Math.max(0, diff);
  const cup = CUPS[cupIndex];
  // Sister sizes keep the same cup volume: band up + cup down, or vice versa.
  const sisterUp = cupIndex > 0 ? `${band + 2}${CUPS[cupIndex - 1]}` : "";
  const sisterDown = cupIndex < CUPS.length - 1 ? `${band - 2}${CUPS[cupIndex + 1]}` : "";
  return { ok: true, band, cup, size: `${band}${cup}`, sisterUp, sisterDown };
}

/** Which chart to show for a product, based on how it is sized. */
export function chartKind(sizes: string[]): "bra" | "letter" | "none" {
  if (sizes.some((s) => /^\d{2}[A-Z]+$/.test(s))) return "bra";
  if (sizes.some((s) => /^(\d?X{0,2}[SML]|XXL|\dXL)$/.test(s))) return "letter";
  return "none";
}
