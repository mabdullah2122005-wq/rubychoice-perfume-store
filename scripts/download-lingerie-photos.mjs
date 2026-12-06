// Downloads the placeholder lingerie photos used by the catalog and homepage.
// They are free Unsplash photos (https://unsplash.com/license) served from the
// public images CDN, cropped to the shapes the site needs. Replace them with
// your own product photography before launch: keep the same file names, or
// change prisma/lingerie-catalog.js (PHOTOS) and the homepage to match.
//
// Usage: node scripts/download-lingerie-photos.mjs [--force]
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const force = process.argv.includes("--force");
const PRODUCT_DIR = "public/products/lingerie-photos";
const EDITORIAL_DIR = "public/editorial";

// [file, Unsplash CDN id, focal point "x,y,zoom" (optional)]
// Product shots: 4:5 crops at 1000×1250.
const product = [
  ["bra-black-mesh", "photo-1572358764342-612d02e2d2d2", "0.5,0.78,1.7"],
  ["bra-floral-padded", "photo-1694290340663-65804773ce7a"],
  ["bralette-ruby-lace", "photo-1572109754335-3807540beef2", "0.62,0.62,1.35"],
  ["bralette-white-cotton", "photo-1622116756680-fee39c84f9bd"],
  ["bras-nude-black", "photo-1568441556126-f36ae0900180"],
  ["bra-blue-lace-hanger", "photo-1620228757753-b28dacf3015a"],
  ["bra-black-sports", "photo-1548606703-580672e56c26", "0.5,0.24,1.8"],
  ["bra-blue-lace-hanging", "photo-1620228681518-5f0e3e29940d"],
  ["bra-black-lace", "photo-1599839770015-53df36f312a8"],
  ["bra-blue-lace-detail", "photo-1620228800601-4723775ab061"],
  ["bra-green-cotton", "photo-1624035203840-8121a20672d5"],
  ["bras-rail", "photo-1751547865416-c714d1cf4b23"],
  ["bra-white-lace", "photo-1587631550085-2d4bed859ea9"],
  ["briefs-pastel", "photo-1643539293604-239cc115a150"],
  ["briefs-navy-plaid", "photo-1643539293760-0061e47e6828"],
  ["briefs-grey-black", "photo-1643539293294-2f5a6bdc926c"],
  ["briefs-white-plum", "photo-1643539293449-344f6ca40827"],
  ["briefs-teal-gingham", "photo-1643539292875-ff2ca209d72a"],
  ["brief-nude-lace", "photo-1633699124189-17c808027f4a"],
  ["lace-ivory", "photo-1525169087805-031a4da0623c"],
  ["lace-blush", "photo-1769420290265-6359445daaa4"],
  ["cami-set-black-satin", "photo-1584061606850-a57652a323a4", "0.6,0.5,1.25"],
  ["slip-black-lace", "photo-1547587091-d639c1c338b3"],
  ["camisoles-stack", "photo-1525171254930-643fc658b64e"],
  ["pyjamas-blush", "photo-1768696082668-411638a55476"],
  ["pyjamas-ivory", "photo-1768696083097-600943ad9d05"],
  ["pyjamas-sky", "photo-1768696082915-bdc6774f94c7"],
  ["nightgown-white", "photo-1770294759243-664b21a8ac38"],
  ["bridal-robe", "photo-1782787231541-75bc96dd4fa1"],
  ["satin-pj-navy", "photo-1766056278944-ca0e4f49e61f"],
  ["satin-pj-lavender", "photo-1766056278825-55168658f120"],
  ["satin-pj-ivory", "photo-1770294758942-7ce9ca052986"],
  ["robe-blush", "photo-1766056278976-87f269e3b69c"],
  ["robe-sky", "photo-1770294759006-356f25f4f156"],
  ["robe-black-velvet", "photo-1759229874871-1dd3fb8c4619"],
];

// Editorial shots for the homepage: natural aspect ratio, 1800px wide
// (2400px for the full-width hero slides).
const editorial = [
  ["hero-robe", "photo-1766056278976-87f269e3b69c", 2400],
  ["hero-bras", "photo-1568441556126-f36ae0900180", 2400],
  ["hero-velvet", "photo-1759229874871-1dd3fb8c4619", 2400],
  ["hero-bridal", "photo-1770294758942-7ce9ca052986", 2400],
  ["robe-sky", "photo-1770294759006-356f25f4f156"],
  ["bridal-campaign", "photo-1782787231731-8d6e33a44d8e"],
  ["pyjamas-white", "photo-1766056278842-b754f1e093c0"],
  ["lace-blush", "photo-1769420290265-6359445daaa4"],
  ["lace-white", "photo-1634225234360-7c921a9d2400"],
  ["parcel", "photo-1575833948662-cc99178abbb8"],
  ["bra-blue-lace-hanger", "photo-1620228757753-b28dacf3015a"],
];

function productUrl(id, focal) {
  const q = new URLSearchParams({ auto: "format", fm: "jpg", fit: "crop", w: "1000", h: "1250", q: "78" });
  if (focal) {
    const [x, y, z] = focal.split(",");
    q.set("crop", "focalpoint");
    q.set("fp-x", x);
    q.set("fp-y", y);
    q.set("fp-z", z);
  }
  return `https://images.unsplash.com/${id}?${q}`;
}

const editorialUrl = (id, width = 1800) =>
  `https://images.unsplash.com/${id}?auto=format&fm=jpg&fit=max&w=${width}&q=78`;

async function save(url, file) {
  if (existsSync(file) && !force) return "kept";
  const res = await fetch(url);
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) throw new Error(`${file}: ${res.status} ${type}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return "saved";
}

mkdirSync(PRODUCT_DIR, { recursive: true });
mkdirSync(EDITORIAL_DIR, { recursive: true });
let failed = 0;
for (const [name, id, focal] of product) {
  try {
    console.log(await save(productUrl(id, focal), join(PRODUCT_DIR, `${name}.jpg`)), name);
  } catch (e) {
    failed++;
    console.error("FAILED", e.message);
  }
}
for (const [name, id, width] of editorial) {
  try {
    console.log(await save(editorialUrl(id, width), join(EDITORIAL_DIR, `${name}.jpg`)), `editorial/${name}`);
  } catch (e) {
    failed++;
    console.error("FAILED", e.message);
  }
}
if (failed) process.exitCode = 1;
