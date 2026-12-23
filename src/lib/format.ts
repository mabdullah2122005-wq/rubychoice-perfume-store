// Amounts are stored in paisa (1/100 PKR) to keep integer math; retail
// prices are shown as whole rupees.
const pkr = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

export function formatPrice(cents: number): string {
  return pkr.format(Math.round(cents / 100));
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-PK", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// ---- Order numbers -------------------------------------------------------
// The database counts orders 1, 2, 3…; customers see "RC-" + a code made from
// that count, e.g. "RC-482917":
//   - every order gets a different code (the scramble below is one-to-one),
//   - the codes don't reveal how many orders the shop has had,
//   - the last digit is a check digit (Luhn), so a mistyped number is caught
//     instead of opening someone else's order,
//   - it never starts with 0, so it reads the same on the phone and in Excel.
// Orders 1–90,000 get 5 digits + check (6 in all), the next 900,000 get 6 + check.
// NEVER change these numbers: printed invoices and courier slips carry the codes.
const SCRAMBLE = [
  { from: 1, count: 90_000, low: 10_000, mul: 7_919, add: 31_337 },
  { from: 90_001, count: 900_000, low: 100_000, mul: 7_919, add: 313_373 },
] as const;

function luhnDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

/** Inverse of a mod m (a and m coprime). */
function inverse(a: number, m: number): number {
  let [r0, r1, s0, s1] = [m, a % m, 0, 1];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return ((s0 % m) + m) % m;
}

/** The order code shown everywhere (e.g. "RC-482917"). */
export function formatOrderNumber(orderNumber: number): string {
  const band = SCRAMBLE.find((b) => orderNumber >= b.from && orderNumber < b.from + b.count);
  // Past a million orders: plain number (never reached in practice).
  if (!band) return `RC-${orderNumber}`;
  const i = orderNumber - band.from;
  const code = String(band.low + ((i * band.mul + band.add) % band.count));
  return `RC-${code}${luhnDigit(code)}`;
}

/**
 * The database number behind whatever a customer or staff member types
 * ("RC-482917", "rc 482917", "#482917", "482917"); null when it isn't a real
 * order code (wrong length or a wrong check digit, e.g. one digit mistyped).
 */
export function parseOrderNumber(input: string): number | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length < 2) return null;
  const code = digits.slice(0, -1);
  if (luhnDigit(code) !== Number(digits.slice(-1))) return null;
  const value = Number(code);
  const band = SCRAMBLE.find((b) => code.length === String(b.low).length && value >= b.low && value < b.low + b.count);
  if (!band) return null;
  const i = (((value - band.low - band.add) % band.count) + band.count) % band.count;
  const n = band.from + ((i * inverse(band.mul, band.count)) % band.count);
  return formatOrderNumber(n) === `RC-${digits}` ? n : null;
}

/**
 * Reassuring delivery estimate — 3 to 6 days out (dispatch + 2–4 day transit),
 * shown like other brands ("Est. delivery: 8–11 July").
 */
export function estimatedDelivery(createdAt: Date | string): string {
  const base = new Date(createdAt);
  const min = new Date(base);
  min.setDate(min.getDate() + 3);
  const max = new Date(base);
  max.setDate(max.getDate() + 6);
  const sameMonth = min.getMonth() === max.getMonth();
  const day = (d: Date) => d.getDate();
  const monthYear = (d: Date) =>
    d.toLocaleDateString("en-PK", { month: "long", year: "numeric" });
  return sameMonth
    ? `${day(min)}–${day(max)} ${monthYear(max)}`
    : `${day(min)} ${min.toLocaleDateString("en-PK", { month: "short" })} – ${day(max)} ${max.toLocaleDateString("en-PK", { month: "short" })} ${max.getFullYear()}`;
}
