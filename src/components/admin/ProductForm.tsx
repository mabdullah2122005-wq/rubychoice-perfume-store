"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { site, type TagSlug } from "@/lib/site";
import { braGrid, cupRank, discountPercent, ONE_SIZE, variantKey } from "@/lib/catalog";
import { collectionsFor } from "@/lib/collections";
import { formatPrice } from "@/lib/format";
import { Panel } from "@/components/admin/ui";

export type ProductFormValues = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  style: string;
  fabric: string;
  features: string;
  care: string;
  tags: TagSlug[];
  sizeOptions: string[];
  /** `image` = the colour's main photo, `images` = its other photos. */
  colors: { name: string; hex: string; image: string; images: string[] }[];
  /** Other photos of a product without colours. */
  images: string[];
  image: string;
  priceCents: number;
  compareAtCents: number | null;
  costCents: number | null;
  featured: boolean;
  published: boolean;
  /** Pieces per "size|colour" key; null = an older product with one total only. */
  variantStock: Record<string, number> | null;
  /** The one total (shown for older products without per-size stock). */
  stock: number;
};

type SizeMode = "bra" | "clothing" | "one";
type ColorRow = { uid: string; name: string; hex: string; photos: string[] };

const MAX_PHOTOS = 9; // main + 8 more
const MAX_SIDE = 1600; // px — photos are resized in the browser before upload

const empty: ProductFormValues = {
  slug: "",
  name: "",
  tagline: "",
  description: "",
  category: "Bras",
  style: "",
  fabric: "",
  features: "",
  care: "Hand wash cold in a lingerie bag. Do not tumble dry. Dry flat in shade.",
  tags: [],
  sizeOptions: [],
  colors: [],
  images: [],
  image: "",
  priceCents: 150000,
  compareAtCents: null,
  costCents: null,
  featured: false,
  published: true,
  variantStock: {},
  stock: 0,
};

const labelClass = "mb-1 block text-xs uppercase tracking-widest text-ink-soft";
const chipClass = (on: boolean) =>
  `rounded-[3px] border px-3 py-1.5 text-xs transition ${
    on ? "border-ink bg-ink text-cream" : "border-parchment bg-surface text-ink hover:border-ink/40"
  }`;

const dedupe = (list: string[]) => [...new Set(list.filter(Boolean))];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** Clothing sizes in the usual order, other sizes after in the order added. */
function orderClothing(sizes: string[]): string[] {
  const known: readonly string[] = site.sizeChoices.clothing;
  return [...sizes].sort((a, b) => {
    const ia = known.indexOf(a);
    const ib = known.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return 0;
  });
}

const sortBands = (b: string[]) => [...b].sort((x, y) => Number(x) - Number(y));
const sortCups = (c: string[]) => [...c].sort((x, y) => cupRank(x) - cupRank(y) || x.localeCompare(y));
const defaultMode = (category: string): SizeMode =>
  category === "Bras" || category === "Bra & Panty Sets" ? "bra" : "clothing";

// ---- sale: "% off" or "Rs off" the normal price ----------------------------
// Saved as before: priceCents = what shoppers pay, compareAtCents = the normal
// price shown crossed out (null = not on sale).
type SaleKind = "percent" | "amount";
const MAX_SALE_PERCENT = 90;

/** Sale price in paisa, rounded to whole rupees. */
function salePriceFor(regular: number, kind: SaleKind, value: number): number {
  if (!(value > 0)) return regular;
  return kind === "percent" ? Math.round((regular * (100 - value)) / 10000) * 100 : regular - Math.round(value * 100);
}

/** Reads a saved price + crossed-out price back into the sale controls. */
function initSale(v: ProductFormValues): { regular: number | null; on: boolean; kind: SaleKind; value: string } {
  if (v.compareAtCents && v.compareAtCents > v.priceCents) {
    const regular = v.compareAtCents;
    const p = Math.round((1 - v.priceCents / regular) * 100);
    const asPercent = p >= 1 && p <= MAX_SALE_PERCENT && salePriceFor(regular, "percent", p) === v.priceCents;
    return asPercent
      ? { regular, on: true, kind: "percent", value: String(p) }
      : { regular, on: true, kind: "amount", value: String(Math.round((regular - v.priceCents) / 100)) };
  }
  return { regular: v.priceCents, on: false, kind: "percent", value: "" };
}

/** Turns saved product values into the form's working state. */
function initState(v: ProductFormValues, isNew: boolean) {
  const sizes = v.sizeOptions;
  const grid = braGrid(sizes);
  const mode: SizeMode = isNew && sizes.length === 0 ? defaultMode(v.category) : sizes.length === 0 ? "one" : grid ? "bra" : "clothing";
  const bands = grid?.bands ?? [];
  const cups = grid?.cups ?? [];
  const braOff = grid ? bands.flatMap((b) => cups.map((c) => b + c)).filter((s) => !sizes.includes(s)) : [];
  const colors: ColorRow[] = v.colors.map((c, i) => ({
    uid: `k${i}`,
    name: c.name,
    hex: c.hex,
    photos: dedupe([c.image, ...c.images]),
  }));
  // A colour without its own photo showed the product photo: keep it visible.
  if (colors.length && colors[0].photos.length === 0 && v.image) colors[0].photos = [v.image];
  const photos = colors.length ? [] : dedupe([v.image, ...v.images]);
  const qty: Record<string, string> = {};
  for (const [key, n] of Object.entries(v.variantStock ?? {})) {
    const cut = key.indexOf("|");
    const size = key.slice(0, cut);
    const color = key.slice(cut + 1);
    const uid = colors.length ? colors.find((c) => c.name === color)?.uid : "";
    if (uid !== undefined) qty[`${size}|${uid}`] = String(n);
  }
  return { mode, bands, cups, braOff, clothing: mode === "clothing" ? sizes : [], colors, photos, qty };
}

/** Shrinks a photo to at most 1600px on its long side (JPEG) before upload. */
async function shrinkPhoto(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.type === "image/jpeg" && file.size <= 900_000) {
      bmp.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    return blob ?? file;
  } catch {
    return file; // the server checks the type and size
  }
}

async function uploadPhoto(file: File): Promise<string> {
  const blob = await shrinkPhoto(file);
  const body = new FormData();
  body.append("file", blob, "photo.jpg");
  const res = await fetch("/api/admin/media", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error ?? "The photo could not be uploaded.");
  return data.url;
}

/** Rupee input backed by an integer-paisa value. */
function RupeeInput({
  id,
  value,
  onChange,
  required,
  min = 1,
}: {
  id: string;
  value: number | null;
  onChange: (cents: number | null) => void;
  required?: boolean;
  min?: number;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">Rs</span>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        className="field pl-9"
        required={required}
        min={min}
        max={100000}
        step={1}
        value={value === null ? "" : Math.round(value / 100)}
        onChange={(e) => onChange(e.target.value ? Math.round(Number(e.target.value) * 100) : null)}
      />
    </div>
  );
}

export default function ProductForm({
  productId,
  initial,
  canSeeCost,
}: {
  productId?: string;
  initial?: ProductFormValues;
  /** Owner and finance staff only. */
  canSeeCost: boolean;
}) {
  const router = useRouter();
  const start = initial ?? empty;
  const isNew = !productId;
  const [init] = useState(() => initState(start, isNew));
  const [form, setForm] = useState(start);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [mode, setMode] = useState<SizeMode>(init.mode);
  const [bands, setBands] = useState<string[]>(init.bands);
  const [cups, setCups] = useState<string[]>(init.cups);
  const [braOff, setBraOff] = useState<string[]>(init.braOff);
  const [clothing, setClothing] = useState<string[]>(init.clothing);
  const [customSize, setCustomSize] = useState("");
  const [colors, setColors] = useState<ColorRow[]>(init.colors);
  const [photos, setPhotos] = useState<string[]>(init.photos);
  const [qty, setQty] = useState<Record<string, string>>(init.qty);
  const [fillValue, setFillValue] = useState("");
  const [sale, setSale] = useState(() => initSale(start));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const uidCounter = useRef(0);
  const legacy = !isNew && start.variantStock === null;
  const loadedStock = useMemo(() => new Map(Object.entries(start.variantStock ?? {})), [start.variantStock]);

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // ---- sizes ---------------------------------------------------------------
  const sizes = useMemo(() => {
    if (mode === "one") return [];
    if (mode === "bra") {
      const off = new Set(braOff);
      return sortBands(bands).flatMap((b) => sortCups(cups).map((c) => b + c)).filter((s) => !off.has(s));
    }
    return orderClothing(clothing);
  }, [mode, bands, cups, braOff, clothing]);
  const sizeList = sizes.length ? sizes : [ONE_SIZE];
  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

  function addCustomSize() {
    const s = customSize.trim().replace(/\|/g, "").slice(0, 20);
    if (s && !clothing.includes(s)) setClothing((c) => [...c, s]);
    setCustomSize("");
  }

  // ---- colours & photos ----------------------------------------------------
  function addColor(c?: { name: string; hex: string }) {
    if (c && colors.some((x) => x.name.toLowerCase() === c.name.toLowerCase())) return;
    const uid = `n${++uidCounter.current}`;
    const row: ColorRow = { uid, name: c?.name ?? "", hex: c?.hex ?? "#f1bfc4", photos: [] };
    if (colors.length === 0) {
      // The first colour takes over the product's photos and stock numbers.
      row.photos = photos;
      setPhotos([]);
      setQty((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k.endsWith("|") ? `${k}${uid}` : k, v])));
    }
    setColors((list) => [...list, row]);
  }
  function removeColor(uid: string) {
    const row = colors.find((c) => c.uid === uid);
    if (!row) return;
    if (colors.length === 1) {
      // Last colour gone: its photos and stock become the product's own.
      setPhotos(row.photos);
      setQty((q) =>
        Object.fromEntries(Object.entries(q).flatMap(([k, v]) => (k.endsWith(`|${uid}`) ? [[k.slice(0, -uid.length), v]] : [])))
      );
    }
    setColors((list) => list.filter((c) => c.uid !== uid));
  }
  function updateColor(uid: string, patch: Partial<ColorRow>) {
    setColors((list) => list.map((c) => (c.uid === uid ? { ...c, ...patch } : c)));
  }
  function updatePhotos(uid: string, fn: (p: string[]) => string[]) {
    if (uid === "") setPhotos(fn);
    else setColors((list) => list.map((c) => (c.uid === uid ? { ...c, photos: fn(c.photos) } : c)));
  }

  // ---- stock -----------------------------------------------------------------
  const stockRows = colors.length ? colors : [{ uid: "", name: "", hex: "", photos: [] }];
  const cellValue = (size: string, uid: string) => qty[`${size}|${uid}`] ?? "";
  const total = stockRows.reduce((sum, r) => sum + sizeList.reduce((s, size) => s + (Number(cellValue(size, r.uid)) || 0), 0), 0);
  function setCell(size: string, uid: string, value: string) {
    setQty((q) => ({ ...q, [`${size}|${uid}`]: value.replace(/\D/g, "").slice(0, 5) }));
  }
  function fillEmpty() {
    const n = fillValue.replace(/\D/g, "").slice(0, 5);
    if (!n) return;
    setQty((q) => {
      const next = { ...q };
      for (const r of stockRows) for (const s of sizeList) if (!next[`${s}|${r.uid}`]) next[`${s}|${r.uid}`] = n;
      return next;
    });
  }

  // ---- price & sale -----------------------------------------------------------
  const regularCents = sale.regular ?? 0;
  const saleValue = Number(sale.value) || 0;
  const salePrice = sale.on ? salePriceFor(regularCents, sale.kind, saleValue) : regularCents;
  const saleError = !sale.on
    ? ""
    : !saleValue
      ? `Enter how much off (${sale.kind === "percent" ? "%" : "Rs"}).`
      : sale.kind === "percent" && saleValue > MAX_SALE_PERCENT
        ? `A sale can be at most ${MAX_SALE_PERCENT}% off.`
        : salePrice < 100 || salePrice >= regularCents
          ? "The discount must be less than the price."
          : "";
  function setSaleKind(kind: SaleKind) {
    // Keep the same sale price when switching between % and Rs.
    setSale((s) => {
      if (s.kind === kind) return s;
      const price = s.regular ?? 0;
      const now = salePriceFor(price, s.kind, Number(s.value) || 0);
      const value =
        !s.value || !price || now >= price
          ? ""
          : kind === "amount"
            ? String(Math.round((price - now) / 100))
            : String(Math.round((1 - now / price) * 100));
      return { ...s, kind, value };
    });
  }

  // ---- where it shows ---------------------------------------------------------
  const onSale = sale.on;
  const showsOn = form.published
    ? [
        { label: "All products", href: "/shop" },
        ...collectionsFor({ category: form.category, style: form.style, tags: form.tags, onSale }).map((c) => ({
          label: c.label,
          href: `/shop/${c.slug}`,
        })),
        ...(form.featured ? [{ label: "Homepage (featured)", href: "/" }] : []),
      ]
    : [];
  const styleIdeas = site.styleSuggestions[form.category] ?? [];

  function setCategory(category: string) {
    set("category", category);
    // A new product with no sizes picked yet: offer the usual size type.
    if (isNew && sizes.length === 0) setMode(defaultMode(category));
  }

  function toggleTag(slug: TagSlug) {
    setForm((f) => ({ ...f, tags: f.tags.includes(slug) ? f.tags.filter((t) => t !== slug) : [...f.tags, slug] }));
  }

  // ---- save ------------------------------------------------------------------
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const named = colors.map((c) => ({ ...c, name: c.name.trim() }));
    const names = named.map((c) => c.name.toLowerCase());
    if (names.some((n) => !n)) return setError("Give every colour a name.");
    if (new Set(names).size !== names.length) return setError("Two colours have the same name.");
    const mainPhoto = named.length ? named.find((c) => c.photos.length)?.photos[0] : photos[0];
    if (!mainPhoto) return setError("Add at least one photo.");
    if (regularCents < 100) return setError("Enter the price.");
    if (saleError) return setError(saleError);
    if (mode === "bra" && sizes.length === 0) return setError("Pick at least one band (number) and one cup (letter).");
    if (mode === "clothing" && sizes.length === 0) return setError("Pick at least one size, or choose “One size”.");
    if (legacy && start.stock > 0 && total === 0) {
      return setError(
        `Enter how many you have of each size first (this product still has one total of ${start.stock}). “Fill empty boxes” sets them all at once.`
      );
    }

    const variants = sizeList.flatMap((size) =>
      stockRows.map((r) => {
        const color = colors.length ? r.name.trim() : "";
        const was = loadedStock.get(variantKey(size, color));
        return { size, color, stock: Number(cellValue(size, r.uid)) || 0, ...(was !== undefined ? { was } : {}) };
      })
    );
    const payload = {
      slug: form.slug,
      name: form.name,
      tagline: form.tagline,
      description: form.description,
      category: form.category,
      style: form.style.trim(),
      fabric: form.fabric,
      features: form.features,
      care: form.care,
      tags: form.tags,
      sizeOptions: sizes,
      colors: named.map((c) => ({ name: c.name, hex: c.hex, image: c.photos[0] ?? "", images: c.photos.slice(1) })),
      images: named.length ? [] : photos.slice(1),
      image: mainPhoto,
      variants,
      priceCents: salePrice,
      compareAtCents: sale.on ? regularCents : null,
      ...(canSeeCost ? { costCents: form.costCents } : {}),
      featured: form.featured,
      published: form.published,
    };

    setBusy(true);
    try {
      const res = await fetch(productId ? `/api/admin/products/${productId}` : "/api/admin/products", {
        method: productId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Save failed.");
        return;
      }
      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  const profit = form.costCents !== null && salePrice > 0 ? salePrice - form.costCents : null;

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5 pb-4">
      {/* ---- Basics ---- */}
      <Panel title="Product">
        <div className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="pf-name">Name</label>
            <input
              id="pf-name"
              className="field"
              required
              minLength={2}
              maxLength={80}
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({ ...f, name, ...(slugTouched ? {} : { slug: slugify(name) }) }));
              }}
            />
            <div className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-ink-soft">
              <label htmlFor="pf-slug">Link:</label>
              <span>rubychoice.com/product/</span>
              <input
                id="pf-slug"
                className="min-w-0 flex-1 border-b border-dashed border-parchment bg-transparent px-0.5 py-0.5 text-ink outline-none focus:border-gold"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Lowercase letters, numbers and hyphens"
                maxLength={80}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                }}
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="pf-tagline">Short line under the name</label>
            <input id="pf-tagline" className="field" required minLength={2} maxLength={140} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="pf-description">Description</label>
            <textarea id="pf-description" className="field" required minLength={10} maxLength={4000} rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
        </div>
      </Panel>

      {/* ---- Colours & photos ---- */}
      <Panel title="Colours & photos">
        <p className="text-xs text-ink-soft">Add the colours you sell, then upload photos for each one.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {site.colorFamilies.map((c) => {
            const added = colors.some((x) => x.name.toLowerCase() === c.name.toLowerCase());
            return (
              <button
                key={c.name}
                type="button"
                disabled={added}
                onClick={() => addColor(c)}
                className="flex items-center gap-1.5 rounded-full border border-parchment bg-surface px-2.5 py-1 text-[11px] transition hover:border-ink/40 disabled:opacity-40"
              >
                <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                {c.name}
              </button>
            );
          })}
          <button type="button" onClick={() => addColor()} className="rounded-full border border-dashed border-parchment px-2.5 py-1 text-[11px] text-ink-soft hover:border-ink/40 hover:text-ink">
            + Other colour
          </button>
        </div>

        {colors.length === 0 ? (
          <div className="mt-5">
            <p className="mb-2 text-xs text-ink-soft">No colours: shoppers don&rsquo;t pick a colour. Photos of the product:</p>
            <PhotoStrip photos={photos} onChange={(fn) => updatePhotos("", fn)} label="Product photos" />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {colors.map((c, i) => (
              <div key={c.uid} className="border-t border-parchment pt-4 first:border-t-0 first:pt-0">
                <div className="mb-2.5 flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`Swatch colour for ${c.name || `colour ${i + 1}`}`}
                    className="h-8 w-9 shrink-0 cursor-pointer rounded border border-parchment bg-surface"
                    value={c.hex}
                    onChange={(e) => updateColor(c.uid, { hex: e.target.value })}
                  />
                  <input
                    aria-label={`Colour ${i + 1} name`}
                    className="field !py-1.5 max-w-60"
                    required
                    maxLength={40}
                    placeholder="Colour name"
                    value={c.name}
                    onChange={(e) => updateColor(c.uid, { name: e.target.value.replace(/\|/g, "") })}
                  />
                  {i === 0 && colors.length > 1 && <span className="text-[11px] text-ink-soft">Shown first</span>}
                  <button
                    type="button"
                    onClick={() => removeColor(c.uid)}
                    className="ml-auto text-xs text-ink-soft underline-offset-2 hover:text-wine hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <PhotoStrip photos={c.photos} onChange={(fn) => updatePhotos(c.uid, fn)} label={`${c.name || "Colour"} photos`} />
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-ink-soft">
          The first photo is the main one. On the shop, the second photo shows when someone points at the product.
          Photos are made smaller automatically before upload.
        </p>
      </Panel>

      {/* ---- Where it shows ---- */}
      <Panel title="Where it shows">
        <div className="space-y-5">
          <div>
            <p className={labelClass}>Category</p>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category">
              {site.categories.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={form.category === c} onClick={() => setCategory(c)} className={chipClass(form.category === c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="pf-style">Style</label>
            <input
              id="pf-style"
              className="field"
              maxLength={60}
              list="pf-style-ideas"
              placeholder={styleIdeas[0] ? `e.g. ${styleIdeas[0]}` : "e.g. T-Shirt Bra"}
              value={form.style}
              onChange={(e) => set("style", e.target.value)}
            />
            <datalist id="pf-style-ideas">
              {styleIdeas.map((s) => <option key={s} value={s} />)}
            </datalist>
            {styleIdeas.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {styleIdeas.map((s) => (
                  <button key={s} type="button" onClick={() => set("style", form.style === s ? "" : s)} className={chipClass(form.style === s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className={labelClass}>Details shoppers filter by</p>
            <div className="flex flex-wrap gap-1.5">
              {site.tags.map((t) => (
                <button key={t.slug} type="button" aria-pressed={form.tags.includes(t.slug)} onClick={() => toggleTag(t.slug)} className={chipClass(form.tags.includes(t.slug))}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} />
              Visible in the shop
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
              Featured on the homepage
            </label>
          </div>

          <div className="rounded-md bg-cream px-4 py-3">
            <p className="text-xs font-medium text-ink">This product will show on:</p>
            {showsOn.length === 0 ? (
              <p className="mt-1 text-xs text-ink-soft">Nowhere: it&rsquo;s hidden from the shop.</p>
            ) : (
              <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {showsOn.map((p) => (
                  <li key={p.href}>
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="text-ink-soft underline-offset-2 hover:text-ink hover:underline">
                      {p.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[11px] text-ink-soft">
              Tick &ldquo;On sale&rdquo; under Price to add it to the Sale page. Bridal, Plus size and Maternity each have their own page.
            </p>
          </div>
        </div>
      </Panel>

      {/* ---- Sizes ---- */}
      <Panel title="Sizes">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size type">
          {(
            [
              ["bra", "Bra sizes (band + cup)"],
              ["clothing", "Clothing sizes (S, M, L…)"],
              ["one", "One size"],
            ] as const
          ).map(([m, label]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={chipClass(mode === m)}>
              {label}
            </button>
          ))}
        </div>

        {mode === "bra" && (
          <div className="mt-5 space-y-4">
            <ChipRow
              label="Band (number)"
              options={sortBands(dedupe([...site.sizeChoices.bands, ...bands]))}
              selected={bands}
              onToggle={(b) => setBands((list) => toggle(list, b))}
            />
            <ChipRow
              label="Cup (letter)"
              options={sortCups(dedupe([...site.sizeChoices.cups, ...cups]))}
              selected={cups}
              onToggle={(c) => setCups((list) => toggle(list, c))}
            />
            {bands.length > 0 && cups.length > 0 && (
              <div>
                <p className="mb-2 text-xs text-ink-soft">
                  Sizes you sell. Tap a size you don&rsquo;t make to take it off; tap again to bring it back.
                </p>
                <div className="overflow-x-auto">
                  <table className="border-separate border-spacing-1 text-xs">
                    <tbody>
                      {sortBands(bands).map((b) => (
                        <tr key={b}>
                          {sortCups(cups).map((c) => {
                            const s = b + c;
                            const on = !braOff.includes(s);
                            return (
                              <td key={c}>
                                <button
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() => setBraOff((list) => toggle(list, s))}
                                  className={`h-8 w-12 rounded-[3px] border tabular-nums transition ${
                                    on ? "border-ink/30 bg-surface text-ink" : "border-dashed border-parchment text-ink-soft/50 line-through"
                                  }`}
                                >
                                  {s}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === "clothing" && (
          <div className="mt-5 space-y-3">
            <ChipRow
              label="Sizes"
              options={orderClothing(dedupe([...site.sizeChoices.clothing, ...clothing]))}
              selected={clothing}
              onToggle={(s) => setClothing((list) => toggle(list, s))}
            />
            <div className="flex max-w-xs gap-2">
              <input
                aria-label="Other size"
                className="field !py-1.5"
                maxLength={20}
                placeholder="Other size, e.g. 28 or S/M"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSize();
                  }
                }}
              />
              <button type="button" onClick={addCustomSize} className="btn-outline !px-4 !py-1.5 !text-[10px]">
                Add
              </button>
            </div>
          </div>
        )}

        {mode === "one" && <p className="mt-4 text-xs text-ink-soft">One size: shoppers don&rsquo;t pick a size.</p>}

        {sizes.length > 0 && (
          <p className="mt-4 text-xs text-ink-soft">
            {sizes.length} size{sizes.length === 1 ? "" : "s"}: {sizes.join(" · ")}
          </p>
        )}
      </Panel>

      {/* ---- Stock ---- */}
      <div id="stock" className="scroll-mt-24">
      <Panel title="Stock" action={<span className="text-xs tabular-nums text-ink-soft">{total} in stock</span>}>
        <p className="text-xs text-ink-soft">
          How many pieces you have of each size. Every order takes them off automatically and a cancelled order puts
          them back. A size at 0 is sold out: shoppers see it crossed out and can&rsquo;t order it.
        </p>
        {legacy && (
          <p className="mt-3 rounded-md border border-gold/40 bg-gold/5 px-3 py-2 text-xs text-ink">
            This product only has one total so far ({start.stock} in stock). Enter the number for each size below.
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          <label htmlFor="pf-fill">Fill empty boxes with</label>
          <input
            id="pf-fill"
            inputMode="numeric"
            className="h-8 w-16 rounded border border-parchment bg-surface px-2 text-center text-sm tabular-nums outline-none focus:border-gold"
            value={fillValue}
            onChange={(e) => setFillValue(e.target.value.replace(/\D/g, "").slice(0, 5))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                fillEmpty();
              }
            }}
          />
          <button type="button" onClick={fillEmpty} className="btn-outline !px-3 !py-1.5 !text-[10px]">
            Fill
          </button>
        </div>

        {mode !== "one" && sizes.length === 0 ? (
          <p className="mt-4 text-xs text-ink-soft">Pick the sizes above first; a box for each one appears here.</p>
        ) : (
        <div className="mt-4 space-y-5">
          {stockRows.map((r) => {
            const sub = sizeList.reduce((s, size) => s + (Number(cellValue(size, r.uid)) || 0), 0);
            return (
              <div key={r.uid || "none"}>
                {colors.length > 0 && (
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium">
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: r.hex }} />
                    {r.name || "Unnamed colour"}
                    <span className="font-normal text-ink-soft">· {sub}</span>
                  </p>
                )}
                {mode === "bra" && bands.length > 0 && cups.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="border-separate border-spacing-1 text-xs">
                      <thead>
                        <tr>
                          <th />
                          {sortCups(cups).map((c) => (
                            <th key={c} className="font-normal text-ink-soft">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sortBands(bands).map((b) => (
                          <tr key={b}>
                            <th className="pr-1 text-right font-normal tabular-nums text-ink-soft">{b}</th>
                            {sortCups(cups).map((c) => {
                              const s = b + c;
                              return (
                                <td key={c}>
                                  {braOff.includes(s) ? (
                                    <span className="block h-9 w-14 rounded border border-dashed border-parchment/70" aria-hidden="true" />
                                  ) : (
                                    <StockInput label={`${s}${r.name ? ` ${r.name}` : ""}`} value={cellValue(s, r.uid)} onChange={(v) => setCell(s, r.uid, v)} />
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {sizeList.map((s) => (
                      <div key={s} className="text-center">
                        <p className="mb-1 text-[11px] text-ink-soft">{s}</p>
                        <StockInput label={`${s}${r.name ? ` ${r.name}` : ""}`} value={cellValue(s, r.uid)} onChange={(v) => setCell(s, r.uid, v)} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </Panel>
      </div>

      {/* ---- Price ---- */}
      <Panel title="Price">
        <div className={`grid gap-4 ${canSeeCost ? "sm:grid-cols-2" : "sm:max-w-xs"}`}>
          <div>
            <label className={labelClass} htmlFor="pf-price">Price</label>
            <RupeeInput id="pf-price" required value={sale.regular} onChange={(v) => setSale((s) => ({ ...s, regular: v }))} />
          </div>
          {canSeeCost && (
            <div>
              <label className={labelClass} htmlFor="pf-cost">Cost price</label>
              <RupeeInput id="pf-cost" min={0} value={form.costCents} onChange={(v) => set("costCents", v)} />
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-parchment pt-4">
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={sale.on} onChange={(e) => setSale((s) => ({ ...s, on: e.target.checked }))} />
            On sale
          </label>
          {sale.on && (
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex gap-1.5" role="radiogroup" aria-label="Discount type">
                  {(
                    [
                      ["percent", "% off"],
                      ["amount", "Rs off"],
                    ] as const
                  ).map(([k, label]) => (
                    <button key={k} type="button" role="radio" aria-checked={sale.kind === k} onClick={() => setSaleKind(k)} className={chipClass(sale.kind === k)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-32">
                  {sale.kind === "amount" && (
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">Rs</span>
                  )}
                  <input
                    aria-label={sale.kind === "percent" ? "Percent off" : "Rupees off"}
                    inputMode="numeric"
                    className={`field !py-2 tabular-nums ${sale.kind === "amount" ? "pl-9" : "pr-8"}`}
                    placeholder={sale.kind === "percent" ? "e.g. 20" : "e.g. 300"}
                    value={sale.value}
                    onChange={(e) =>
                      setSale((s) => ({ ...s, value: e.target.value.replace(/\D/g, "").slice(0, s.kind === "percent" ? 2 : 6) }))
                    }
                  />
                  {sale.kind === "percent" && (
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">%</span>
                  )}
                </div>
              </div>
              {saleError ? (
                <p className="mt-2.5 text-xs text-wine">{saleError}</p>
              ) : (
                <p className="mt-2.5 text-sm">
                  Sale price <strong className="tabular-nums">{formatPrice(salePrice)}</strong>{" "}
                  <s className="tabular-nums text-ink-soft">{formatPrice(regularCents)}</s>{" "}
                  <span className="text-ink-soft">· {discountPercent(salePrice, regularCents)}% off</span>
                </p>
              )}
              <p className="mt-1 text-xs text-ink-soft">
                Shoppers see the normal price crossed out, and the product shows on the Sale page. Untick to end the sale.
              </p>
            </div>
          )}
        </div>

        {canSeeCost && (
          <p className="mt-4 text-xs text-ink-soft">
            {profit === null || saleError ? (
              "Cost price = what you pay for one piece. Only you and finance staff see it; it's used for profit in Finance."
            ) : (
              <>
                Profit per piece{sale.on ? " at the sale price" : ""}:{" "}
                <strong className={profit < 0 ? "text-wine" : "text-ink"}>
                  {profit < 0 ? "−" : ""}
                  {formatPrice(Math.abs(profit))}
                </strong>{" "}
                ({Math.round((profit / salePrice) * 100)}% of the price)
              </>
            )}
          </p>
        )}
      </Panel>

      {/* ---- Details ---- */}
      <Panel title="Details">
        <div className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="pf-fabric">Fabric</label>
            <input id="pf-fabric" className="field" maxLength={200} placeholder="e.g. 95% cotton, 5% spandex" value={form.fabric} onChange={(e) => set("fabric", e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="pf-features">Features (one per line)</label>
              <textarea id="pf-features" className="field" maxLength={1500} rows={5} value={form.features} onChange={(e) => set("features", e.target.value)} />
            </div>
            <div>
              <label className={labelClass} htmlFor="pf-care">Care instructions</label>
              <textarea id="pf-care" className="field" maxLength={400} rows={5} value={form.care} onChange={(e) => set("care", e.target.value)} />
            </div>
          </div>
        </div>
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-4 border-t border-parchment bg-cream/95 px-1 py-3 backdrop-blur">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Saving…" : productId ? "Save changes" : "Create product"}
        </button>
        {error ? (
          <p className="text-sm text-wine" role="alert">{error}</p>
        ) : (
          <p className="text-xs text-ink-soft">{total} in stock</p>
        )}
      </div>
    </form>
  );
}

function ChipRow({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div>
      <p className={labelClass}>{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={selected.includes(o)} onClick={() => onToggle(o)} className={`${chipClass(selected.includes(o))} min-w-11 tabular-nums`}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function StockInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const out = value === "" || value === "0";
  return (
    <input
      aria-label={`Stock of ${label}`}
      inputMode="numeric"
      placeholder="0"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-9 w-14 rounded border px-1 text-center text-sm tabular-nums outline-none transition focus:border-gold ${
        out ? "border-parchment bg-cream/60 text-ink-soft placeholder:text-ink-soft/50" : "border-ink/25 bg-surface text-ink"
      }`}
    />
  );
}

/** Photo thumbnails with upload, reorder and remove. The first photo is the main one. */
function PhotoStrip({
  photos,
  onChange,
  label,
}: {
  photos: string[];
  onChange: (fn: (p: string[]) => string[]) => void;
  label: string;
}) {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function add(files: File[]) {
    const list = files.filter((f) => !f.type || f.type.startsWith("image/"));
    if (!list.length) return;
    setError("");
    const room = Math.max(0, MAX_PHOTOS - photos.length - uploading);
    const take = list.slice(0, room);
    if (take.length < list.length) setError(`Up to ${MAX_PHOTOS} photos each.`);
    setUploading((n) => n + take.length);
    for (const file of take) {
      try {
        const url = await uploadPhoto(file);
        onChange((p) => (p.length >= MAX_PHOTOS ? p : [...p, url]));
      } catch (e) {
        setError(e instanceof Error ? e.message : "The photo could not be uploaded.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  const move = (i: number) => onChange((p) => (i <= 0 ? p : [...p.slice(0, i - 1), p[i], p[i - 1], ...p.slice(i + 1)]));
  const remove = (i: number) => onChange((p) => p.filter((_, idx) => idx !== i));

  return (
    <div
      role="group"
      aria-label={label}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void add([...e.dataTransfer.files]);
      }}
      className={`rounded-md transition ${over ? "bg-gold/10 outline outline-1 outline-gold" : ""}`}
    >
      <div className="flex flex-wrap gap-2">
        {photos.map((src, i) => (
          <div key={src} className="group relative h-28 w-[5.6rem] overflow-hidden rounded border border-parchment bg-cream-dark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${label} ${i + 1}`} className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded-sm bg-surface/90 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-ink">
                Main
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/55 px-1 py-0.5">
              <button
                type="button"
                onClick={() => move(i)}
                disabled={i === 0}
                aria-label={`Move photo ${i + 1} earlier`}
                className="px-1 text-xs text-cream disabled:opacity-30"
              >
                ←
              </button>
              <button type="button" onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`} className="px-1 text-xs text-cream hover:text-white">
                ✕
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <div key={`up-${i}`} className="flex h-28 w-[5.6rem] items-center justify-center rounded border border-parchment bg-cream text-[10px] text-ink-soft">
            Uploading…
          </div>
        ))}
        {photos.length + uploading < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-28 w-[5.6rem] flex-col items-center justify-center gap-1 rounded border border-dashed border-ink/25 text-[11px] text-ink-soft transition hover:border-ink/50 hover:text-ink"
          >
            <span className="text-lg leading-none" aria-hidden="true">+</span>
            {photos.length ? "Add more" : "Add photos"}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          void add([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {error && <p className="mt-1.5 text-xs text-wine" role="alert">{error}</p>}
    </div>
  );
}
