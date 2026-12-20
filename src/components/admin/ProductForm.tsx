"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { site, type TagSlug } from "@/lib/site";
import { KEPT_OFF_HOMEPAGE } from "@/lib/home-picks";
import { braGrid, cupRank, discountPercent, ONE_SIZE, sizeLabel, splitBraSize, variantKey } from "@/lib/catalog";
import { collectionsFor } from "@/lib/collections";
import { formatPrice } from "@/lib/format";
import { Panel } from "@/components/admin/ui";
import SortableList from "@/components/admin/SortableList";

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

const labelClass = "mb-1.5 block text-[13px] text-ink";
const hintClass = "mt-1.5 text-xs text-ink-soft";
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

/** The short line under the name, when left empty: the description's first sentence. */
function autoTagline(description: string, name: string): string {
  const first = description.trim().split(/(?<=[.!?])\s+|\n/)[0]?.trim() ?? "";
  const line = first.length > 140 ? `${first.slice(0, 137).replace(/\s+\S*$/, "")}…` : first;
  return line.length >= 2 ? line : name;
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

type ProductFormProps = {
  productId?: string;
  initial?: ProductFormValues;
  /** Owner and finance staff only. */
  canSeeCost: boolean;
};

/**
 * The form keeps the numbers it was opened with from the first touch on: the
 * admin refreshes itself, and saving works out "what changed" by comparing the
 * typed stock with the stock that was loaded. Until it is touched it starts
 * again with the new data (e.g. an order just took a piece).
 */
export default function ProductForm(props: ProductFormProps) {
  const [touched, setTouched] = useState(false);
  const [loaded, setLoaded] = useState({ initial: props.initial, round: 0 });
  if (!touched && JSON.stringify(props.initial) !== JSON.stringify(loaded.initial)) {
    setLoaded({ initial: props.initial, round: loaded.round + 1 });
  }
  const touch = () => setTouched(true);
  return (
    // onInput must not be the capture version: the page would be drawn again
    // before the box's own onChange runs, which puts its old text back.
    <div data-live-hold onPointerDownCapture={touch} onKeyDownCapture={touch} onInput={touch} onDropCapture={touch}>
      <Form key={loaded.round} {...props} initial={loaded.initial} />
    </div>
  );
}

function Form({ productId, initial, canSeeCost }: ProductFormProps) {
  const router = useRouter();
  const start = initial ?? empty;
  const isNew = !productId;
  const [init] = useState(() => initState(start, isNew));
  const [form, setForm] = useState(start);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [editSlug, setEditSlug] = useState(false);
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
  // Band + cup pairs taken off with ✕ (only those still in the picked bands/cups).
  const notSold = mode === "bra" ? sortBands(bands).flatMap((b) => sortCups(cups).map((c) => b + c)).filter((s) => braOff.includes(s)) : [];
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
  /** Colour order = the order shoppers see (first in-stock colour shows first;
   *  the first colour's first photo becomes the product's main photo). */
  function moveColor(from: number, to: number) {
    setColors((list) => {
      const next = [...list];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  }
  const colorLabel = (c: ColorRow, i: number) => c.name.trim() || `colour ${i + 1}`;
  /** "Shown first" on the first colour, a one-tap "Show first" on the others. */
  function firstBadge(c: ColorRow, i: number) {
    if (colors.length < 2) return null;
    return i === 0 ? (
      <span className="shrink-0 rounded-sm bg-gold/15 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-ink">
        Shown first
      </span>
    ) : (
      <button
        type="button"
        onClick={() => moveColor(i, 0)}
        aria-label={`Show ${colorLabel(c, i)} first`}
        className="shrink-0 text-[11px] text-ink-soft underline-offset-2 hover:text-ink hover:underline"
      >
        Show first
      </button>
    );
  }
  function updatePhotos(uid: string, fn: (p: string[]) => string[]) {
    if (uid === "") setPhotos(fn);
    else setColors((list) => list.map((c) => (c.uid === uid ? { ...c, photos: fn(c.photos) } : c)));
  }

  // ---- stock -----------------------------------------------------------------
  const stockRows = colors.length ? colors : [{ uid: "", name: "", hex: "", photos: [] }];
  const cellValue = (size: string, uid: string) => qty[`${size}|${uid}`] ?? "";
  const subtotal = (uid: string) => sizeList.reduce((s, size) => s + (Number(cellValue(size, uid)) || 0), 0);
  const total = stockRows.reduce((sum, r) => sum + subtotal(r.uid), 0);
  // An older product that still keeps one total isn't sold out just because
  // its per-size table is empty, so it gets no sold-out marks until re-entered.
  const marksOn = !(legacy && start.stock > 0);
  const allOut = marksOn && total === 0;
  const colorOut = (uid: string) => marksOn && subtotal(uid) === 0;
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
  const profit = form.costCents !== null && salePrice > 0 ? salePrice - form.costCents : null;

  // ---- where it shows ---------------------------------------------------------
  const showsOn = form.published
    ? [
        { label: "All products", href: "/shop" },
        ...collectionsFor({
          category: form.category,
          style: form.style,
          tags: form.tags,
          onSale: sale.on,
          fabric: form.fabric,
          description: form.description,
          sizes,
        }).map((c) => ({
          label: c.label,
          href: `/shop/${c.slug}`,
        })),
        ...(form.featured ? [{ label: "Homepage", href: "/" }] : []),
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
    if (mode === "bra" && sizes.length === 0) return setError("Pick at least one band and one cup.");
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
      slug: form.slug || slugify(form.name),
      name: form.name,
      tagline: form.tagline.trim() || autoTagline(form.description, form.name),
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

  return (
    <form onSubmit={handleSubmit} className="max-w-6xl">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* ================= main column ================= */}
        <div className="min-w-0 space-y-5">
          {/* ---- Title & description ---- */}
          <Panel>
            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="pf-name">Title</label>
                <input
                  id="pf-name"
                  className="field"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. Lace Push-Up Bra"
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((f) => ({ ...f, name, ...(slugTouched ? {} : { slug: slugify(name) }) }));
                  }}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="pf-description">Description</label>
                <textarea
                  id="pf-description"
                  className="field"
                  required
                  minLength={10}
                  maxLength={4000}
                  rows={6}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </div>
            </div>
          </Panel>

          {/* ---- Media ---- */}
          <Panel title="Media">
            {colors.length === 0 ? (
              <PhotoStrip photos={photos} onChange={(fn) => updatePhotos("", fn)} label="Product photos" />
            ) : (
              <SortableList
                items={colors}
                getKey={(c) => c.uid}
                itemLabel={colorLabel}
                onMove={moveColor}
                className="space-y-2"
                renderItem={(c, i, handle) => (
                  <div className="py-1.5 pr-1">
                    <div className="mb-2 flex items-center gap-1.5 text-xs text-ink-soft">
                      {colors.length > 1 && handle}
                      <span className="h-3 w-3 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                      <span className="mr-1 text-ink">{c.name || "New colour"}</span>
                      {colorOut(c.uid) && <SoldOutBadge />}
                      {firstBadge(c, i)}
                    </div>
                    <PhotoStrip photos={c.photos} onChange={(fn) => updatePhotos(c.uid, fn)} label={`${c.name || "Colour"} photos`} />
                  </div>
                )}
              />
            )}
            <p className={hintClass}>
              Click &ldquo;Add photos&rdquo; or drop photos here. The first photo is the main one; the second shows when
              shoppers point at the product.
              {colors.length > 1
                ? " Each colour has its own photos. Drag ⠿ to change the colour order: the colour at the top is the one shoppers see first."
                : colors.length > 0
                  ? " Each colour has its own photos."
                  : ""}
            </p>
          </Panel>

          {/* ---- Pricing ---- */}
          <Panel title="Pricing">
            <div className={`grid gap-4 ${canSeeCost ? "sm:grid-cols-2" : "sm:max-w-xs"}`}>
              <div>
                <label className={labelClass} htmlFor="pf-price">Price</label>
                <RupeeInput id="pf-price" required value={sale.regular} onChange={(v) => setSale((s) => ({ ...s, regular: v }))} />
              </div>
              {canSeeCost && (
                <div>
                  <label className={labelClass} htmlFor="pf-cost">Cost per item</label>
                  <RupeeInput id="pf-cost" min={0} value={form.costCents} onChange={(v) => set("costCents", v)} />
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={sale.on} onChange={(e) => setSale((s) => ({ ...s, on: e.target.checked }))} />
                On sale
              </label>
              {sale.on && (
                <div className="mt-3 rounded-md bg-cream px-4 py-3">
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
                  <p className="mt-1 text-xs text-ink-soft">Shoppers see the normal price crossed out. Untick to end the sale.</p>
                </div>
              )}
            </div>

            {canSeeCost && (
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-parchment pt-4 text-sm sm:max-w-sm">
                {profit === null || saleError ? (
                  <p className="col-span-2 text-xs text-ink-soft">
                    Cost per item = what you pay for one piece. Only you and finance staff see it.
                  </p>
                ) : (
                  <>
                    <div>
                      <p className="text-xs text-ink-soft">Profit{sale.on ? " (sale price)" : ""}</p>
                      <p className={`tabular-nums ${profit < 0 ? "text-wine" : ""}`}>
                        {profit < 0 ? "−" : ""}
                        {formatPrice(Math.abs(profit))}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-soft">Margin</p>
                      <p className="tabular-nums">{Math.round((profit / salePrice) * 100)}%</p>
                    </div>
                  </>
                )}
              </div>
            )}
          </Panel>

          {/* ---- Sizes, colours & stock ---- */}
          <div id="stock" className="scroll-mt-24">
            <Panel
              title="Sizes, colours & stock"
              action={allOut ? <SoldOutBadge>Sold out · 0 in stock</SoldOutBadge> : <span className="text-xs tabular-nums text-ink-soft">{total} in stock</span>}
            >
              <div className="space-y-5">
                {/* Size type + choices */}
                <div>
                  <p className={labelClass}>Sizes</p>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size type">
                    {(
                      [
                        ["bra", "Bra (band + cup)"],
                        ["clothing", "S, M, L…"],
                        ["one", "One size"],
                      ] as const
                    ).map(([m, label]) => (
                      <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={chipClass(mode === m)}>
                        {label}
                      </button>
                    ))}
                  </div>

                  {mode === "bra" && (
                    <div className="mt-4 space-y-3">
                      <ChipRow
                        label="Band"
                        options={sortBands(dedupe([...site.sizeChoices.bands, ...bands]))}
                        selected={bands}
                        onToggle={(b) => setBands((list) => toggle(list, b))}
                      />
                      <ChipRow
                        label="Cup"
                        options={sortCups(dedupe([...site.sizeChoices.cups, ...cups]))}
                        selected={cups}
                        onToggle={(c) => setCups((list) => toggle(list, c))}
                      />
                    </div>
                  )}

                  {mode === "clothing" && (
                    <div className="mt-4 space-y-3">
                      <ChipRow
                        label="Size"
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
                </div>

                {/* Colours */}
                <div className="border-t border-parchment pt-4">
                  <p className={labelClass}>Colours</p>
                  {colors.length > 0 && (
                    <SortableList
                      items={colors}
                      getKey={(c) => c.uid}
                      itemLabel={colorLabel}
                      onMove={moveColor}
                      className="mb-3 space-y-1"
                      renderItem={(c, i, handle) => (
                        <div className="flex items-center gap-2 py-1 pr-1">
                          {colors.length > 1 && handle}
                          <input
                            type="color"
                            aria-label={`Swatch colour for ${c.name || `colour ${i + 1}`}`}
                            className="h-8 w-9 shrink-0 cursor-pointer rounded border border-parchment bg-surface"
                            value={c.hex}
                            onChange={(e) => updateColor(c.uid, { hex: e.target.value })}
                          />
                          <input
                            aria-label={`Colour ${i + 1} name`}
                            className="field !py-1.5 max-w-56"
                            required
                            maxLength={40}
                            placeholder="Colour name"
                            value={c.name}
                            onChange={(e) => updateColor(c.uid, { name: e.target.value.replace(/\|/g, "") })}
                          />
                          {colorOut(c.uid) && <SoldOutBadge />}
                          {firstBadge(c, i)}
                          <button
                            type="button"
                            onClick={() => removeColor(c.uid)}
                            className="ml-1 text-xs text-ink-soft underline-offset-2 hover:text-wine hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    />
                  )}
                  {colors.length > 1 && (
                    <p className={`${hintClass} !mt-0 mb-3`}>
                      Drag ⠿ to change the order. The top colour is the one shoppers see first, and its first photo is the
                      product&apos;s main photo (if it&apos;s sold out, the first colour in stock shows instead).
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {site.colorFamilies
                      .filter((c) => !colors.some((x) => x.name.toLowerCase() === c.name.toLowerCase()))
                      .map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => addColor(c)}
                          className="flex items-center gap-1.5 rounded-full border border-parchment bg-surface px-2.5 py-1 text-[11px] transition hover:border-ink/40"
                        >
                          <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />+ {c.name}
                        </button>
                      ))}
                    <button
                      type="button"
                      onClick={() => addColor()}
                      className="rounded-full border border-dashed border-parchment px-2.5 py-1 text-[11px] text-ink-soft hover:border-ink/40 hover:text-ink"
                    >
                      + Other colour
                    </button>
                  </div>
                  {colors.length === 0 && <p className={hintClass}>No colours: shoppers only pick a size.</p>}
                </div>

                {/* Stock table */}
                <div className="border-t border-parchment pt-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[13px] text-ink">Stock</p>
                      <p className="text-xs text-ink-soft">Orders take stock off by themselves. 0 = sold out (crossed out for shoppers).</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-ink-soft">
                      <label htmlFor="pf-fill">Fill empty with</label>
                      <input
                        id="pf-fill"
                        inputMode="numeric"
                        className="h-8 w-14 rounded border border-parchment bg-surface px-2 text-center text-sm tabular-nums outline-none focus:border-gold"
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
                  </div>
                  {legacy && (
                    <p className="mt-3 rounded-md border border-gold/40 bg-gold/5 px-3 py-2 text-xs text-ink">
                      This product only has one total so far ({start.stock} in stock). Enter the number for each size below.
                    </p>
                  )}

                  {mode !== "one" && sizes.length === 0 ? (
                    <p className="mt-4 text-xs text-ink-soft">
                      {mode === "bra" ? "Pick at least one band and one cup above." : "Pick the sizes above."} A row for each size
                      appears here.
                    </p>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-parchment text-left text-xs text-ink-soft">
                            {mode === "bra" ? (
                              <>
                                <th className="w-16 py-2 pr-3 font-normal">Band</th>
                                <th className="w-16 py-2 pr-3 font-normal">Cup</th>
                              </>
                            ) : (
                              <th className="py-2 pr-3 font-normal">Size</th>
                            )}
                            {stockRows.map((r) => (
                              <th key={r.uid || "none"} className="px-1 py-2 text-center font-normal">
                                {colors.length ? (
                                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                    <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ backgroundColor: r.hex }} />
                                    {r.name || "Colour"}
                                  </span>
                                ) : (
                                  "In stock"
                                )}
                                {colors.length > 0 && colorOut(r.uid) && (
                                  <span className="mt-1 block">
                                    <SoldOutBadge />
                                  </span>
                                )}
                              </th>
                            ))}
                            {mode === "bra" && <th className="w-8" aria-label="Remove" />}
                          </tr>
                        </thead>
                        <tbody>
                          {sizeList.map((s, i) => {
                            const bra = mode === "bra" ? splitBraSize(s) : null;
                            const newBand = bra && i > 0 && splitBraSize(sizeList[i - 1])?.band !== bra.band;
                            return (
                              <tr key={s} className={newBand ? "border-t border-parchment" : ""}>
                                {bra ? (
                                  <>
                                    <td className="py-1 pr-3 tabular-nums">{bra.band}</td>
                                    <td className="py-1 pr-3">{bra.cup}</td>
                                  </>
                                ) : (
                                  <td className="py-1 pr-3">{s === ONE_SIZE ? "One size" : s}</td>
                                )}
                                {stockRows.map((r) => (
                                  <td key={r.uid || "none"} className="px-1 py-1 text-center">
                                    <StockInput
                                      label={`${sizeLabel(s)}${r.name ? ` in ${r.name}` : ""}`}
                                      value={cellValue(s, r.uid)}
                                      onChange={(v) => setCell(s, r.uid, v)}
                                      markZero={marksOn}
                                    />
                                  </td>
                                ))}
                                {mode === "bra" && (
                                  <td className="py-1 text-right">
                                    <button
                                      type="button"
                                      onClick={() => setBraOff((list) => [...list, s])}
                                      aria-label={`Don't sell ${sizeLabel(s)}`}
                                      title="Don't sell this size"
                                      className="px-1.5 text-ink-soft/60 hover:text-wine"
                                    >
                                      ✕
                                    </button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                        {sizeList.length > 1 && (
                          <tfoot>
                            <tr className="border-t border-parchment text-xs text-ink-soft">
                              <td colSpan={mode === "bra" ? 2 : 1} className="py-2 pr-3">Total</td>
                              {stockRows.map((r) => (
                                <td
                                  key={r.uid || "none"}
                                  className={`px-1 py-2 text-center tabular-nums ${colorOut(r.uid) ? "font-semibold text-wine" : ""}`}
                                >
                                  {subtotal(r.uid)}
                                </td>
                              ))}
                              {mode === "bra" && <td />}
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  )}

                  {notSold.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
                      <span>Not sold:</span>
                      {notSold.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setBraOff((list) => list.filter((x) => x !== s))}
                          title="Sell this size again"
                          className="rounded-full border border-dashed border-parchment px-2.5 py-0.5 hover:border-ink/40 hover:text-ink"
                        >
                          {sizeLabel(s)} <span aria-hidden="true">+</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Panel>
          </div>

          {/* ---- More details ---- */}
          <Panel title="More details">
            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="pf-tagline">
                  Short line under the title <span className="text-ink-soft">(optional)</span>
                </label>
                <input
                  id="pf-tagline"
                  className="field"
                  maxLength={140}
                  placeholder="Left empty, the first sentence of the description is used"
                  value={form.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="pf-fabric">Fabric</label>
                <input id="pf-fabric" className="field" maxLength={200} placeholder="e.g. 95% cotton, 5% spandex" value={form.fabric} onChange={(e) => set("fabric", e.target.value)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="pf-features">Features (one per line)</label>
                  <textarea id="pf-features" className="field" maxLength={1500} rows={4} value={form.features} onChange={(e) => set("features", e.target.value)} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="pf-care">Care instructions</label>
                  <textarea id="pf-care" className="field" maxLength={400} rows={4} value={form.care} onChange={(e) => set("care", e.target.value)} />
                </div>
              </div>
            </div>
          </Panel>

          {/* ---- Page link ---- */}
          <Panel title="Page link">
            {editSlug ? (
              <div>
                <div className="flex items-center gap-1 text-sm">
                  <span className="shrink-0 text-ink-soft">rubychoice.com/product/</span>
                  <input
                    id="pf-slug"
                    aria-label="Page link"
                    className="field !py-1.5"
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
                {!isNew && <p className={hintClass}>Changing it breaks links people already shared and the Google listing.</p>}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="min-w-0 break-all text-ink-soft">
                  rubychoice.com/product/<span className="text-ink">{form.slug || "…"}</span>
                </p>
                <button type="button" onClick={() => setEditSlug(true)} className="text-xs text-ink-soft underline underline-offset-2 hover:text-ink">
                  Edit
                </button>
              </div>
            )}
            {isNew && !editSlug && <p className={hintClass}>Made from the title automatically.</p>}
          </Panel>
        </div>

        {/* ================= side column ================= */}
        <div className="min-w-0 space-y-5 lg:sticky lg:top-20">
          <Panel title="Status">
            <label className="sr-only" htmlFor="pf-status">Status</label>
            <select
              id="pf-status"
              className="field"
              value={form.published ? "active" : "draft"}
              onChange={(e) => set("published", e.target.value === "active")}
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
            </select>
            <p className={hintClass}>{form.published ? "Visible in the shop." : "Hidden from the shop until you make it Active."}</p>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
              Show on the homepage
            </label>
            <p className={hintClass}>
              {form.slug in KEPT_OFF_HOMEPAGE
                ? `Kept off the homepage for now: ${KEPT_OFF_HOMEPAGE[form.slug]}. It stays in the shop.`
                : "Ticked pieces come first in their homepage row while they are in stock."}
            </p>
          </Panel>

          <Panel title="Product organization">
            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="pf-category">Category</label>
                <select id="pf-category" className="field" value={form.category} onChange={(e) => setCategory(e.target.value)}>
                  {site.categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="pf-style">Type</label>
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
                  {styleIdeas.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
                {styleIdeas.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {styleIdeas.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => set("style", form.style === s ? "" : s)}
                        className={`rounded-full border px-2 py-0.5 text-[11px] transition ${
                          form.style === s ? "border-ink bg-ink text-cream" : "border-parchment text-ink-soft hover:border-ink/40 hover:text-ink"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className={labelClass}>Tags</p>
                <div className="flex flex-wrap gap-1">
                  {site.tags.map((t) => {
                    const on = form.tags.includes(t.slug);
                    return (
                      <button
                        key={t.slug}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleTag(t.slug)}
                        className={`rounded-full border px-2 py-0.5 text-[11px] transition ${
                          on ? "border-ink bg-ink text-cream" : "border-parchment text-ink-soft hover:border-ink/40 hover:text-ink"
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
                <p className={hintClass}>Shoppers filter by these.</p>
              </div>
            </div>
          </Panel>

          <Panel title="Shows on">
            {showsOn.length === 0 ? (
              <p className="text-xs text-ink-soft">Nowhere yet: it&rsquo;s a draft.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {showsOn.map((p) => (
                  <li key={p.href}>
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="text-ink underline-offset-2 hover:underline">
                      {p.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p className={hintClass}>Updates as you change the category, type, tags and sale.</p>
          </Panel>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 mt-5 flex flex-wrap items-center gap-4 border-t border-parchment bg-cream/95 py-3 backdrop-blur">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Saving…" : productId ? "Save" : "Save product"}
        </button>
        {error ? (
          <p className="text-sm text-wine" role="alert">{error}</p>
        ) : allOut ? (
          <SoldOutBadge>Sold out · 0 in stock</SoldOutBadge>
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
      <p className="mb-1.5 text-xs text-ink-soft">{label}</p>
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

/** Solid claret "Sold out" pill: meant to be impossible to miss. */
function SoldOutBadge({ children = "Sold out" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-block shrink-0 whitespace-nowrap rounded-full bg-wine px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cream">
      {children}
    </span>
  );
}

function StockInput({
  label,
  value,
  onChange,
  markZero = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Tint empty / 0 cells red so sold-out sizes stand out. */
  markZero?: boolean;
}) {
  const out = value === "" || value === "0";
  return (
    <input
      aria-label={`Stock of ${label}${out && markZero ? " (sold out)" : ""}`}
      inputMode="numeric"
      placeholder="0"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-9 w-16 rounded border px-1 text-center text-sm tabular-nums outline-none transition focus:border-gold ${
        !out
          ? "border-ink/25 bg-surface text-ink"
          : markZero
            ? "border-wine/35 bg-wine/[0.06] font-medium text-wine placeholder:text-wine/70"
            : "border-parchment bg-cream/60 text-ink-soft placeholder:text-ink-soft/50"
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
  const empty = photos.length === 0 && uploading === 0;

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
      {empty ? (
        // Nothing yet: one big drop area, like Shopify.
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-ink/25 px-4 py-8 text-sm text-ink-soft transition hover:border-ink/50 hover:text-ink"
        >
          <span className="rounded-[3px] border border-ink/30 bg-surface px-3 py-1.5 text-xs text-ink">Add photos</span>
          <span className="text-xs">or drop them here (JPG, PNG or WebP)</span>
        </button>
      ) : (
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
              Add more
            </button>
          )}
        </div>
      )}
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
