// Generates the placeholder product artwork: clean flat-lay vector
// illustrations (no models, which suits the Pakistani market), one per product
// colour, plus category tiles and homepage banners.
//   node scripts/generate-lingerie-art.mjs
// Output: public/products/lingerie/*.svg, public/products/lingerie/categories/*.svg,
// public/banners/*.svg. Replace with real flat-lay photos when available.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { products, PALETTE, PACKS, colorSlug } = require("../prisma/lingerie-catalog.js");

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const outProducts = join(root, "products", "lingerie");
const outCategories = join(outProducts, "categories");
const outBanners = join(root, "banners");
for (const d of [outProducts, outCategories, outBanners]) mkdirSync(d, { recursive: true });

// ————— colour helpers —————
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (r) => "#" + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
};
const lum = (h) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const dark = (h, t) => mix(h, "#000000", t);
const light = (h, t) => mix(h, "#ffffff", t);

// Palette for one garment colour.
function tones(hex) {
  const l = lum(hex);
  return {
    base: hex,
    edge: l > 0.8 ? mix(hex, "#7a5c55", 0.45) : dark(hex, l < 0.15 ? 0.0 : 0.32),
    deep: l < 0.15 ? light(hex, 0.12) : dark(hex, 0.14),
    trim: l < 0.15 ? light(hex, 0.22) : dark(hex, 0.22),
    lace: l < 0.25 ? light(hex, 0.35) : dark(hex, 0.3),
    sheen: l < 0.2 ? 0.16 : 0.42,
  };
}

let uid = 0;
const id = (p) => `${p}${++uid}`;

// ————— reusable bits —————
function defsFor(t) {
  const sheen = id("sh"), lace = id("lc");
  const defs = `
  <radialGradient id="${sheen}" cx="0.38" cy="0.28" r="0.75">
    <stop offset="0" stop-color="#ffffff" stop-opacity="${t.sheen}"/>
    <stop offset="0.55" stop-color="#ffffff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity="0.10"/>
  </radialGradient>
  <pattern id="${lace}" width="34" height="34" patternUnits="userSpaceOnUse">
    <circle cx="17" cy="17" r="6" fill="none" stroke="${t.lace}" stroke-width="1.6" opacity="0.7"/>
    <circle cx="17" cy="17" r="1.8" fill="${t.lace}" opacity="0.7"/>
    <path d="M17 5 C21 9 21 13 17 11 C13 13 13 9 17 5Z M17 29 C21 25 21 21 17 23 C13 21 13 25 17 29Z M5 17 C9 13 13 13 11 17 C13 21 9 21 5 17Z M29 17 C25 13 21 13 23 17 C21 21 25 21 29 17Z" fill="${t.lace}" opacity="0.45"/>
    <circle cx="0" cy="0" r="3" fill="none" stroke="${t.lace}" stroke-width="1.2" opacity="0.5"/>
    <circle cx="34" cy="34" r="3" fill="none" stroke="${t.lace}" stroke-width="1.2" opacity="0.5"/>
  </pattern>`;
  return { defs, sheen: `url(#${sheen})`, lace: `url(#${lace})` };
}

// A filled shape with outline + soft sheen (+ optional lace texture).
function shape(d, t, g, { fill = t.base, lace = false, sw = 3 } = {}) {
  return `<path d="${d}" fill="${fill}" stroke="${t.edge}" stroke-width="${sw}" stroke-linejoin="round"/>` +
    (lace ? `<path d="${d}" fill="${g.lace}"/>` : "") +
    `<path d="${d}" fill="${g.sheen}"/>`;
}
const strap = (d, t, w = 12) =>
  `<path d="${d}" fill="none" stroke="${t.edge}" stroke-width="${w + 5}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="${t.base}" stroke-width="${w}" stroke-linecap="round"/>`;
const scallop = (d, t, w = 9) =>
  `<path d="${d}" fill="none" stroke="${t.lace}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="0.1 ${w + 4}" opacity="0.9"/>`;
const bow = (x, y, t, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 C-14 -14 -30 -10 -28 0 C-30 10 -14 14 0 0Z M0 0 C14 -14 30 -10 28 0 C30 10 14 14 0 0Z" fill="${t.trim}" stroke="${t.edge}" stroke-width="1.5"/>
    <path d="M-3 2 L-10 22 M3 2 L10 22" stroke="${t.trim}" stroke-width="3" stroke-linecap="round"/>
    <circle r="5" fill="${t.trim}" stroke="${t.edge}" stroke-width="1.5"/></g>`;
const mirror = (d) =>
  d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${800 - Number(x)} ${y}`);

// ————— garments (drawn in an 800×1000 space) —————
function bra(t, g, variant = "tshirt", { lace = false } = {}) {
  let out = "";
  const cupFull = "M400 520 C396 440 340 365 262 362 C222 362 196 392 186 440 C176 492 190 548 228 584 C272 624 352 628 400 584 Z";
  const cupPlunge = "M400 600 C394 520 332 412 264 380 C222 366 192 396 184 446 C176 500 196 556 238 590 C290 630 360 640 400 600 Z";
  const band = "M92 500 C200 548 300 590 400 592 C500 590 600 548 708 500 L714 556 C600 610 500 650 400 652 C300 650 200 610 86 556 Z";

  if (variant === "sports") {
    const strapL = "M206 340 C214 262 232 198 254 146 L326 146 C306 206 302 278 312 360 Z";
    out += shape(strapL, t, g) + shape(mirror(strapL), t, g);
    const body = "M190 330 C240 300 290 330 330 380 C360 410 380 420 400 420 C420 420 440 410 470 380 C510 330 560 300 610 330 L640 560 C560 590 480 600 400 600 C320 600 240 590 160 560 Z";
    out += shape(body, t, g);
    out += shape("M160 560 C240 590 320 600 400 600 C480 600 560 590 640 560 L648 642 C560 672 480 682 400 682 C320 682 240 672 152 642 Z", t, g, { fill: t.deep });
    out += `<path d="M330 380 C360 450 440 450 470 380" fill="none" stroke="${t.edge}" stroke-width="2" opacity="0.5"/>`;
    out += `<path d="M170 598 C260 628 540 628 630 598" fill="none" stroke="${t.trim}" stroke-width="3" stroke-dasharray="10 8"/>`;
    return out;
  }

  if (variant === "bralette") {
    out += strap("M300 336 C304 260 310 200 318 140", t, 7) + strap("M500 336 C496 260 490 200 482 140", t, 7);
    out += shape("M110 548 C200 580 300 600 400 602 C500 600 600 580 690 548 L694 590 C600 626 500 644 400 646 C300 644 200 626 106 590 Z", t, g, { fill: t.deep, lace });
    const tri = "M400 566 L192 566 C214 476 254 404 300 330 C344 404 380 482 400 566 Z";
    out += shape(tri, t, g, { lace }) + shape(mirror(tri), t, g, { lace });
    if (lace) out += scallop("M300 330 C254 404 214 476 192 566", t, 8) + scallop("M500 330 C546 404 586 476 608 566", t, 8);
    out += bow(400, 560, t, 0.8);
    return out;
  }

  // classic constructions
  const cup = variant === "pushup" ? cupPlunge : cupFull;
  out += strap("M262 372 C262 300 280 220 312 148", t) + strap("M538 372 C538 300 520 220 488 148", t);
  out += `<rect x="268" y="246" width="22" height="12" rx="3" fill="${t.edge}" transform="rotate(-14 279 252)"/>`;
  out += `<rect x="510" y="246" width="22" height="12" rx="3" fill="${t.edge}" transform="rotate(14 521 252)"/>`;
  out += shape(band, t, g, { fill: t.deep, lace });
  // hook-and-eye ends
  out += `<rect x="78" y="506" width="22" height="52" rx="5" fill="${t.trim}" stroke="${t.edge}" stroke-width="2"/>`;
  out += `<rect x="700" y="506" width="22" height="52" rx="5" fill="${t.trim}" stroke="${t.edge}" stroke-width="2"/>`;
  out += shape(cup, t, g, { lace }) + shape(mirror(cup), t, g, { lace });

  if (variant === "fullcup" || variant === "nursing" || variant === "frontopen") {
    out += `<path d="M300 372 C288 452 300 532 334 612" fill="none" stroke="${t.edge}" stroke-width="2" opacity="0.55"/>`;
    out += `<path d="M500 372 C512 452 500 532 466 612" fill="none" stroke="${t.edge}" stroke-width="2" opacity="0.55"/>`;
  }
  if (variant === "pushup") {
    out += `<path d="M196 520 C250 560 330 590 398 590" fill="none" stroke="${t.edge}" stroke-width="2" opacity="0.5"/>`;
    out += `<path d="M604 520 C550 560 470 590 402 590" fill="none" stroke="${t.edge}" stroke-width="2" opacity="0.5"/>`;
  }
  if (lace) {
    const top = variant === "pushup" ? "M400 600 C394 520 332 412 264 380 C222 366 192 396 184 446" : "M400 520 C396 440 340 365 262 362 C222 362 196 392 186 440";
    out += scallop(top, t) + scallop(mirror(top), t);
  }
  if (variant === "nursing") {
    out += `<rect x="248" y="362" width="28" height="18" rx="5" fill="${t.trim}" stroke="${t.edge}" stroke-width="2"/>`;
    out += `<rect x="524" y="362" width="28" height="18" rx="5" fill="${t.trim}" stroke="${t.edge}" stroke-width="2"/>`;
  }
  if (variant === "frontopen") {
    for (const y of [530, 552, 574]) out += `<path d="M390 ${y} L410 ${y}" stroke="${t.edge}" stroke-width="4" stroke-linecap="round"/>`;
  } else {
    out += bow(400, variant === "pushup" ? 600 : 552, t, 0.9);
  }
  return out;
}

function panty(t, g, variant = "brief", { lace = false } = {}) {
  const shapes = {
    brief: ["M180 360 C300 372 500 372 620 360 L608 470 C548 520 478 600 452 712 C420 722 380 722 348 712 C322 600 252 520 192 470 Z", "M180 360 C300 372 500 372 620 360 L618 394 C500 406 300 406 182 394 Z"],
    bikini: ["M200 420 C300 450 500 450 600 420 L594 446 C530 470 470 560 446 690 C418 700 382 700 354 690 C330 560 270 470 206 446 Z", "M200 420 C300 450 500 450 600 420 L597 440 C500 470 300 470 203 440 Z"],
    highwaist: ["M214 280 C320 290 480 290 586 280 L612 470 C552 530 480 610 454 722 C420 732 380 732 346 722 C320 610 248 530 188 470 Z", "M214 280 C320 290 480 290 586 280 L589 318 C480 328 320 328 211 318 Z"],
    hipster: ["M188 380 C300 392 500 392 612 380 L616 520 C560 560 490 620 460 700 C420 708 380 708 340 700 C310 620 240 560 184 520 Z", "M188 380 C300 392 500 392 612 380 L613 404 C500 416 300 416 187 404 Z"],
    boyshort: ["M190 370 C300 382 500 382 610 370 L626 620 C560 640 480 650 430 652 C418 618 382 618 370 652 C320 650 240 640 174 620 Z", "M190 370 C300 382 500 382 610 370 L612 400 C500 412 300 412 188 400 Z"],
  };
  const [body, waist] = shapes[variant] ?? shapes.brief;
  let out = shape(body, t, g, { lace });
  out += shape(waist, t, g, { fill: t.deep });
  if (lace) out += scallop(waist.split(" L")[0], t, 8);
  out += bow(400, variant === "highwaist" ? 330 : variant === "bikini" ? 452 : 410, t, 0.75);
  return out;
}

function nighty(t, g, { lace = false } = {}) {
  let out = strap("M330 300 L318 112", t, 7) + strap("M470 300 L482 112", t, 7);
  const body = "M300 300 C330 330 370 350 400 352 C430 350 470 330 500 300 L520 420 C560 560 620 760 660 900 C560 930 240 930 140 900 C180 760 240 560 280 420 Z";
  out += shape(body, t, g);
  const bodice = "M296 296 C330 340 370 354 400 356 C430 354 470 340 504 296 L524 432 C480 452 440 457 400 457 C360 457 320 452 276 432 Z";
  out += shape(bodice, t, g, { fill: t.deep, lace: true });
  out += `<path d="M276 432 C320 452 480 452 524 432" fill="none" stroke="${t.trim}" stroke-width="6"/>`;
  out += `<path d="M330 470 C320 600 300 760 280 905 M470 470 C480 600 500 760 520 905" fill="none" stroke="${t.edge}" stroke-width="2" opacity="0.25"/>`;
  if (lace) out += scallop("M140 900 C240 930 560 930 660 900", t, 11);
  out += bow(400, 446, t, 0.8);
  return out;
}

function gown(t, g, opts) {
  // Nighty in the middle, an open long robe either side of it.
  const robeT = tones(lum(t.base) < 0.3 ? light(t.base, 0.1) : dark(t.base, 0.06));
  let out = `<g transform="translate(400 540) scale(0.86) translate(-400 -540)">${nighty(t, g, opts)}</g>`;
  const panel = "M232 150 L336 126 L352 330 L318 940 C250 952 170 946 112 936 L196 390 L150 470 L76 432 Z";
  out += shape(panel, robeT, g) + shape(mirror(panel), robeT, g);
  const cuff = "M76 432 L150 470 L162 448 L90 408 Z";
  out += shape(cuff, robeT, g, { fill: robeT.deep, lace: true }) + shape(mirror(cuff), robeT, g, { fill: robeT.deep, lace: true });
  out += `<path d="M336 126 L352 330 L318 940 M464 126 L448 330 L482 940" fill="none" stroke="${robeT.trim}" stroke-width="8" stroke-linecap="round"/>`;
  out += `<path d="M206 600 C260 612 320 614 350 606 M594 600 C540 612 480 614 450 606" fill="none" stroke="${robeT.trim}" stroke-width="12" stroke-linecap="round"/>`;
  return out;
}

function pyjama(t, g) {
  const pip = lum(t.base) > 0.7 ? dark(t.base, 0.4) : "#ffffff";
  let out = shape("M262 520 L538 520 L580 930 L428 930 L400 640 L372 930 L220 930 Z", t, g);
  out += shape("M262 520 L538 520 L540 552 L260 552 Z", t, g, { fill: t.deep });
  out += `<path d="M392 552 C384 580 372 596 362 604 M408 552 C416 580 428 596 438 604" stroke="${pip}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  out += shape("M250 140 L335 118 Q400 170 465 118 L550 140 L660 250 L600 300 L552 268 L556 500 L244 500 L248 268 L200 300 L140 250 Z", t, g);
  out += `<path d="M335 118 L370 204 L400 168 L430 204 L465 118" fill="${t.deep}" stroke="${t.edge}" stroke-width="3" stroke-linejoin="round"/>`;
  out += `<path d="M400 170 L400 500" stroke="${t.edge}" stroke-width="2" opacity="0.6"/>`;
  for (const y of [236, 306, 376, 446]) out += `<circle cx="410" cy="${y}" r="7" fill="${pip}" stroke="${t.edge}" stroke-width="2"/>`;
  out += `<path d="M140 250 L200 300 M660 250 L600 300 M244 500 L556 500 M220 930 L372 930 M428 930 L580 930" stroke="${pip}" stroke-width="5" stroke-linecap="round"/>`;
  out += `<path d="M290 330 L350 330 L350 370 L290 370 Z" fill="none" stroke="${pip}" stroke-width="3"/>`;
  return out;
}

function camisole(t, g, { long = false, lace = false } = {}) {
  let out = strap("M320 250 L316 110", t, 6) + strap("M480 250 L484 110", t, 6);
  const body = long
    ? "M300 250 C340 290 370 300 400 300 C430 300 460 290 500 250 C520 320 540 360 566 380 L612 900 C500 932 300 932 188 900 L234 380 C260 360 280 320 300 250 Z"
    : "M300 250 C340 290 370 300 400 300 C430 300 460 290 500 250 C520 320 540 360 566 380 L590 760 C500 790 300 790 210 760 L234 380 C260 360 280 320 300 250 Z";
  out += shape(body, t, g);
  out += shape("M300 250 C340 290 370 300 400 300 C430 300 460 290 500 250 L512 296 C470 330 430 340 400 340 C370 340 330 330 288 296 Z", t, g, { fill: t.deep, lace: true });
  if (lace) out += scallop("M300 250 C340 290 370 300 400 300 C430 300 460 290 500 250", t, 8);
  if (lace && long) out += scallop("M188 900 C300 932 500 932 612 900", t, 10);
  out += bow(400, 322, t, 0.6);
  return out;
}

function shaper(t, g) {
  let out = shape("M230 180 C330 190 470 190 570 180 L600 520 C560 600 490 680 460 780 C420 790 380 790 340 780 C310 680 240 600 200 520 Z", t, g);
  out += shape("M300 260 C360 270 440 270 500 260 L520 520 C480 560 320 560 280 520 Z", t, g, { fill: t.deep });
  out += `<path d="M230 180 C330 190 470 190 570 180" fill="none" stroke="${t.trim}" stroke-width="12"/>`;
  out += `<path d="M300 260 L280 520 M500 260 L520 520" stroke="${t.edge}" stroke-width="2" opacity="0.5"/>`;
  return out;
}

function bodyShaper(t, g) {
  let out = strap("M300 170 L310 80", t, 16) + strap("M500 170 L490 80", t, 16);
  out += shape("M268 160 C330 230 470 230 532 160 L556 300 C576 400 590 480 600 560 C560 630 490 700 460 790 C420 800 380 800 340 790 C310 700 240 630 200 560 C210 480 224 400 244 300 Z", t, g);
  out += shape("M300 380 C360 392 440 392 500 380 L520 560 C470 600 330 600 280 560 Z", t, g, { fill: t.deep });
  out += `<path d="M268 160 C330 230 470 230 532 160" fill="none" stroke="${t.trim}" stroke-width="8"/>`;
  return out;
}

function garment(kind, hex, art = {}) {
  const t = tones(hex);
  const g = defsFor(t);
  let body;
  switch (kind) {
    case "bra": body = bra(t, g, art.variant, art); break;
    case "panty": body = `<g transform="translate(0 40)">${panty(t, g, art.variant, art)}</g>`; break;
    case "set":
      body = `<g transform="translate(120 -18) scale(0.7)">${bra(t, g, art.variant, art)}</g>` +
        `<g transform="translate(100 252) scale(0.75)">${panty(t, g, art.panty ?? "bikini", art)}</g>`;
      break;
    case "nighty": body = nighty(t, g, art); break;
    case "gown": body = gown(t, g, art); break;
    case "pyjama": body = pyjama(t, g); break;
    case "camisole": body = camisole(t, g, art); break;
    case "slip": body = camisole(t, g, { ...art, long: true }); break;
    case "shaper": body = shaper(t, g); break;
    case "bodyshaper": body = bodyShaper(t, g); break;
    default: throw new Error(`unknown garment ${kind}`);
  }
  return { defs: g.defs, body };
}

// Vertical centre (in the 800×1000 drawing space) of each garment, used to
// centre it in the frame, plus its natural display scale.
const FRAME = {
  bra: { c: 400, s: 0.95 },
  panty: { c: 575, s: 1.2 },
  set: { c: 440, s: 0.95 },
  nighty: { c: 521, s: 0.92 },
  gown: { c: 538, s: 0.9 },
  pyjama: { c: 524, s: 0.92 },
  camisole: { c: 450, s: 1.0 },
  slip: { c: 521, s: 0.92 },
  shaper: { c: 485, s: 1.05 },
  bodyshaper: { c: 440, s: 0.98 },
};

// Scale/rotate a garment about the canvas centre; `s` is relative to the
// garment's natural scale and `y` is measured from the centred position.
const place = (kind, inner, { x = 0, y = 0, s = 1, r = 0 } = {}) => {
  const f = FRAME[kind];
  const scale = f.s * s;
  const cy = 500 + y - (f.c - 500) * scale;
  return `<g transform="translate(${400 + x} ${cy}) rotate(${r}) scale(${scale}) translate(-400 -500)">${inner}</g>`;
};

function canvas(w, h, bg, content, defs = "") {
  const bgId = id("bg");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs>
  <linearGradient id="${bgId}" x1="0" y1="0" x2="0.4" y2="1">
    <stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/>
  </linearGradient>${defs}
</defs>
<rect width="${w}" height="${h}" fill="url(#${bgId})"/>
${content}
</svg>
`;
}

function productSvg(product, colorName) {
  const art = product.art;
  const leadHex = PALETTE[colorName];
  const packColors = art.pack ? (PACKS[colorName] ?? [colorName]).slice(0, art.pack).map((c) => PALETTE[c]) : null;
  const tint = mix(leadHex, "#fff8f6", lum(leadHex) > 0.85 ? 0.55 : 0.86);
  const bg = [light(tint, 0.35), tint];
  let defs = "";
  let content = `<circle cx="400" cy="500" r="350" fill="#ffffff" opacity="0.45"/>`;
  content += `<ellipse cx="400" cy="940" rx="230" ry="18" fill="#3b1f27" opacity="0.06"/>`;

  if (packColors) {
    const wide = art.shape === "bra";
    const layout = packColors.length === 3
      ? wide
        ? [{ x: -50, y: -190, s: 0.62, r: -5 }, { x: 0, y: 0, s: 0.62 }, { x: 50, y: 190, s: 0.62, r: 5 }]
        : [{ x: -110, y: -100, s: 0.66, r: -9 }, { x: 110, y: -100, s: 0.66, r: 9 }, { x: 0, y: 120, s: 0.72 }]
      : wide
        ? [{ x: -40, y: -125, s: 0.7, r: -5 }, { x: 40, y: 135, s: 0.7, r: 5 }]
        : [{ x: -95, y: -30, s: 0.8, r: -6 }, { x: 95, y: 40, s: 0.8, r: 6 }];
    packColors.forEach((hex, i) => {
      const gmt = garment(art.shape, hex, art);
      defs += gmt.defs;
      content += place(art.shape, gmt.body, layout[i]);
    });
  } else {
    const gmt = garment(art.shape, leadHex, art);
    defs += gmt.defs;
    content += place(art.shape, gmt.body);
  }
  return canvas(800, 1000, bg, content, defs);
}

// ————— write product images —————
let count = 0;
for (const p of products) {
  for (const c of p.colors) {
    writeFileSync(join(outProducts, `${p.slug}-${colorSlug(c)}.svg`), productSvg(p, c));
    count++;
  }
}

// ————— category tiles (4:5) —————
const RUBY = PALETTE.Ruby, BLUSH = PALETTE.Blush;
function compose(items, bg) {
  let defs = "", content = `<circle cx="400" cy="470" r="360" fill="#ffffff" opacity="0.35"/>`;
  for (const it of items) {
    const g = garment(it.kind, it.hex, it.art ?? {});
    defs += g.defs;
    content += place(it.kind, g.body, it.at);
  }
  return { defs, content, bg };
}
const categories = {
  bras: compose([
    { kind: "bra", hex: BLUSH, art: { variant: "tshirt" }, at: { x: -40, y: -110, s: 0.72, r: -8 } },
    { kind: "bra", hex: RUBY, art: { variant: "pushup", lace: true }, at: { x: 30, y: 110, s: 0.8, r: 4 } },
  ], ["#fbeef0", "#f3d9dd"]),
  panties: compose([
    { kind: "panty", hex: PALETTE.Skin, art: { variant: "brief" }, at: { x: -110, y: -70, s: 0.62, r: -10 } },
    { kind: "panty", hex: BLUSH, art: { variant: "hipster" }, at: { x: 110, y: -70, s: 0.62, r: 10 } },
    { kind: "panty", hex: RUBY, art: { variant: "bikini", lace: true }, at: { x: 0, y: 150, s: 0.7 } },
  ], ["#fdf1ec", "#f6dcd3"]),
  sets: compose([{ kind: "set", hex: RUBY, art: { variant: "pushup", panty: "bikini", lace: true }, at: { s: 0.95 } }], ["#fbe9ec", "#f1cdd4"]),
  nightwear: compose([
    { kind: "pyjama", hex: PALETTE.Lavender, at: { x: -120, y: 30, s: 0.68, r: -6 } },
    { kind: "nighty", hex: PALETTE.Maroon, art: { lace: true }, at: { x: 110, y: 20, s: 0.78, r: 4 } },
  ], ["#f3eef8", "#e5dcef"]),
  shapewear: compose([
    { kind: "bodyshaper", hex: PALETTE.Mocha, at: { x: -110, y: 0, s: 0.72, r: -6 } },
    { kind: "shaper", hex: PALETTE.Skin, at: { x: 120, y: 60, s: 0.7, r: 6 } },
  ], ["#fbf1ea", "#f1ddd0"]),
  camisoles: compose([
    { kind: "slip", hex: PALETTE.Skin, art: { lace: true }, at: { x: -110, y: 10, s: 0.8, r: -5 } },
    { kind: "camisole", hex: PALETTE.White, art: { lace: true }, at: { x: 120, y: 40, s: 0.78, r: 5 } },
  ], ["#fbf3ef", "#efe1da"]),
  bridal: compose([{ kind: "gown", hex: RUBY, art: { lace: true }, at: { s: 0.95 } }], ["#fbe7ea", "#efc7cf"]),
};
for (const [name, c] of Object.entries(categories)) {
  writeFileSync(join(outCategories, `${name}.svg`), canvas(800, 1000, c.bg, c.content, c.defs));
}

// ————— homepage hero slides (4:5) —————
const heroes = {
  "hero-everyday": compose([
    { kind: "bra", hex: PALETTE.Skin, art: { variant: "tshirt" }, at: { x: 0, y: -150, s: 0.7, r: -4 } },
    { kind: "panty", hex: PALETTE.Skin, art: { variant: "hipster" }, at: { x: -100, y: 220, s: 0.55, r: -8 } },
    { kind: "panty", hex: BLUSH, art: { variant: "brief" }, at: { x: 110, y: 230, s: 0.55, r: 8 } },
  ], ["#fbf0ec", "#f3dcd5"]),
  "hero-bridal": compose([
    { kind: "set", hex: RUBY, art: { variant: "pushup", panty: "bikini", lace: true }, at: { s: 0.95 } },
  ], ["#fbe6ea", "#eec3cc"]),
  "hero-nightwear": compose([
    { kind: "nighty", hex: BLUSH, art: { lace: true }, at: { x: -90, y: 10, s: 0.8, r: -5 } },
    { kind: "pyjama", hex: PALETTE.Lavender, at: { x: 120, y: 60, s: 0.62, r: 6 } },
  ], ["#f6eff8", "#e6dbef"]),
};
for (const [name, c] of Object.entries(heroes)) {
  writeFileSync(join(outBanners, `${name}.svg`), canvas(800, 1000, c.bg, c.content, c.defs));
}

console.log(`Wrote ${count} product images, ${Object.keys(categories).length} category tiles, ${Object.keys(heroes).length} hero slides.`);
