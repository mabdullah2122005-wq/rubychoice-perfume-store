"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { site, type TagSlug } from "@/lib/site";
import { cleanSoldOut, ONE_SIZE, variantKey } from "@/lib/catalog";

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
  /** `images` = extra photos of that colour (the card fades to the first on hover). */
  colors: { name: string; hex: string; image: string; images: string[] }[];
  /** "size|colour" keys marked sold out (see lib/catalog.ts). */
  soldOut: string[];
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  image: string;
  featured: boolean;
  published: boolean;
};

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
  sizeOptions: [...site.sizePresets.bra],
  colors: [],
  soldOut: [],
  priceCents: 150000,
  compareAtCents: null,
  stock: 20,
  image: "/products/lingerie/categories/bras.svg",
  featured: false,
  published: true,
};

const inputClass = "field";
const labelClass = "mb-1 block text-xs uppercase tracking-widest text-ink-soft";

const presets: { label: string; sizes: readonly string[] }[] = [
  { label: "Bra sizes (30A–44DD)", sizes: site.sizePresets.bra },
  { label: "S–XXL", sizes: site.sizePresets.letter },
  { label: "M–4XL (plus)", sizes: site.sizePresets.letterPlus },
  { label: "One size", sizes: [] },
];

/** Rupee input backed by an integer-paisa value. */
function RupeeInput({
  id,
  value,
  onChange,
  required,
}: {
  id: string;
  value: number | null;
  onChange: (cents: number | null) => void;
  required?: boolean;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">Rs</span>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        className={`${inputClass} pl-9`}
        required={required}
        min={1}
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
}: {
  productId?: string;
  initial?: ProductFormValues;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductFormValues>(initial ?? empty);
  const [sizeText, setSizeText] = useState((initial ?? empty).sizeOptions.join(", "));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setSizes(text: string) {
    setSizeText(text);
    const list = [...new Set(text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];
    set("sizeOptions", list);
  }

  function toggleTag(slug: TagSlug) {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(slug) ? f.tags.filter((t) => t !== slug) : [...f.tags, slug],
    }));
  }

  function updateColor(i: number, key: "name" | "hex" | "image", value: string) {
    setForm((f) => ({
      ...f,
      colors: f.colors.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)),
    }));
  }
  function updateColorImages(i: number, images: string[]) {
    setForm((f) => ({
      ...f,
      colors: f.colors.map((c, idx) => (idx === i ? { ...c, images } : c)),
    }));
  }
  function addColor(c?: { name: string; hex: string }) {
    setForm((f) =>
      c && f.colors.some((x) => x.name === c.name)
        ? f
        : { ...f, colors: [...f.colors, { name: c?.name ?? "", hex: c?.hex ?? "#f1bfc4", image: "", images: [] }] }
    );
  }
  function removeColor(i: number) {
    setForm((f) => ({ ...f, colors: f.colors.filter((_, idx) => idx !== i) }));
  }
  /** Marks the given size/colour keys sold out, or back in stock if they all already are. */
  function toggleSoldOut(keys: string[]) {
    setForm((f) => {
      const next = new Set(f.soldOut);
      const allOut = keys.every((k) => next.has(k));
      for (const k of keys) {
        if (allOut) next.delete(k);
        else next.add(k);
      }
      return { ...f, soldOut: [...next] };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        productId ? `/api/admin/products/${productId}` : "/api/admin/products",
        {
          method: productId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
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
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="pf-name">Name</label>
          <input id="pf-name" className={inputClass} required minLength={2} maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="pf-slug">Slug (URL)</label>
          <input id="pf-slug" className={inputClass} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} value={form.slug} onChange={(e) => set("slug", e.target.value)} />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="pf-tagline">Tagline</label>
        <input id="pf-tagline" className={inputClass} required minLength={2} maxLength={140} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
      </div>

      <div>
        <label className={labelClass} htmlFor="pf-description">Description</label>
        <textarea id="pf-description" className={inputClass} required minLength={10} maxLength={4000} rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass} htmlFor="pf-category">Category</label>
          <select id="pf-category" className={inputClass} value={form.category} onChange={(e) => set("category", e.target.value)}>
            {site.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="pf-style">Style</label>
          <input id="pf-style" className={inputClass} maxLength={60} placeholder="e.g. T-Shirt Bra" value={form.style} onChange={(e) => set("style", e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="pf-fabric">Fabric</label>
          <input id="pf-fabric" className={inputClass} maxLength={200} placeholder="e.g. 95% cotton, 5% spandex" value={form.fabric} onChange={(e) => set("fabric", e.target.value)} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="pf-features">Features (one per line)</label>
          <textarea id="pf-features" className={inputClass} maxLength={1500} rows={5} value={form.features} onChange={(e) => set("features", e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="pf-care">Care instructions</label>
          <textarea id="pf-care" className={inputClass} maxLength={400} rows={5} value={form.care} onChange={(e) => set("care", e.target.value)} />
        </div>
      </div>

      <fieldset className="rounded-2xl border border-parchment p-4">
        <legend className="px-1 text-xs uppercase tracking-widest text-ink-soft">Tags (used by filters and collections)</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {site.tags.map((t) => (
            <label
              key={t.slug}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs transition ${
                form.tags.includes(t.slug) ? "border-gold bg-gold text-white" : "border-parchment bg-surface"
              }`}
            >
              <input type="checkbox" className="sr-only" checked={form.tags.includes(t.slug)} onChange={() => toggleTag(t.slug)} />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="rounded-2xl border border-parchment p-4">
        <label className={labelClass} htmlFor="pf-sizes">Sizes (comma separated — leave empty for One Size)</label>
        <textarea id="pf-sizes" className={inputClass} rows={2} value={sizeText} onChange={(e) => setSizes(e.target.value)} />
        <div className="mt-2 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setSizes(p.sizes.join(", "))}
              className="rounded-full border border-parchment px-3 py-1 text-xs text-gold-dark hover:border-gold"
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          {form.sizeOptions.length ? `${form.sizeOptions.length} sizes: ${form.sizeOptions.join(" · ")}` : "One Size"}
        </p>
      </div>

      <div className="rounded-2xl border border-parchment p-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs uppercase tracking-widest text-ink-soft">Colours</p>
          <button type="button" onClick={() => addColor()} className="text-xs uppercase tracking-widest text-gold-dark hover:underline">
            + Custom colour
          </button>
        </div>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {site.colorFamilies.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => addColor(c)}
              title={`Add ${c.name}`}
              className="flex items-center gap-1 rounded-full border border-parchment bg-surface px-2 py-1 text-[11px] hover:border-gold"
            >
              <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
              {c.name}
            </button>
          ))}
        </div>
        {form.colors.length === 0 ? (
          <p className="text-xs text-ink-soft">No colours — the main image is used and no swatches are shown.</p>
        ) : (
          <div className="space-y-2">
            {form.colors.map((c, i) => (
              <div key={i} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:grid-cols-[auto_1fr_2fr_auto]">
                <input
                  type="color"
                  aria-label={`Colour ${i + 1} swatch`}
                  className="h-9 w-10 cursor-pointer rounded border border-parchment bg-surface"
                  value={c.hex}
                  onChange={(e) => updateColor(i, "hex", e.target.value)}
                />
                <input
                  aria-label={`Colour ${i + 1} name`}
                  className={`${inputClass} !py-1.5`}
                  required
                  maxLength={40}
                  placeholder="Name"
                  value={c.name}
                  onChange={(e) => updateColor(i, "name", e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeColor(i)}
                  aria-label={`Remove colour ${i + 1}`}
                  className="shrink-0 rounded-full border border-parchment px-3 py-1.5 text-xs text-wine hover:border-wine sm:order-last"
                >
                  ✕
                </button>
                <input
                  aria-label={`Colour ${i + 1} image path`}
                  className={`${inputClass} col-span-3 !py-1.5 sm:col-span-1`}
                  maxLength={300}
                  placeholder="/products/lingerie/name-colour.svg (optional)"
                  value={c.image}
                  onChange={(e) => updateColor(i, "image", e.target.value)}
                />
                <ExtraPhotosInput
                  label={`Colour ${i + 1} extra photos`}
                  value={c.images}
                  onChange={(images) => updateColorImages(i, images)}
                />
              </div>
            ))}
            <p className="text-xs text-ink-soft">
              Extra photos (optional): more photos of that colour, separated by commas. On the shop, the first extra
              photo shows when someone points at the product card.
            </p>
          </div>
        )}
      </div>

      <SoldOutPicker
        sizes={form.sizeOptions}
        colors={form.colors.map((c) => ({ name: c.name.trim(), hex: c.hex })).filter((c) => c.name)}
        soldOut={form.soldOut}
        onToggle={toggleSoldOut}
        onClear={() => set("soldOut", [])}
      />

      <div>
        <label className={labelClass} htmlFor="pf-image">Main image path</label>
        <input id="pf-image" className={inputClass} required maxLength={300} value={form.image} onChange={(e) => set("image", e.target.value)} />
        {form.image ? (
          <div className="mt-3 inline-block overflow-hidden rounded-xl border border-parchment bg-cream-dark">
            <Image
              src={form.image}
              alt={`Preview of ${form.name || "product image"}`}
              width={160}
              height={160}
              className="h-32 w-32 object-cover"
              unoptimized
            />
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass} htmlFor="pf-price">Price</label>
          <RupeeInput id="pf-price" required value={form.priceCents} onChange={(v) => set("priceCents", v ?? 0)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="pf-compare">Was (optional)</label>
          <RupeeInput id="pf-compare" value={form.compareAtCents} onChange={(v) => set("compareAtCents", v)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="pf-stock">Stock (all sizes)</label>
          <input id="pf-stock" type="number" className={inputClass} required min={0} max={1000000} value={form.stock} onChange={(e) => set("stock", Number(e.target.value))} />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
          Featured on homepage
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} />
          Published (visible in shop)
        </label>
      </div>

      {error && <p className="border border-wine/40 bg-wine/5 px-3 py-2 text-sm text-wine" role="alert">{error}</p>}

      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? "Saving…" : productId ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}

const splitPaths = (text: string) => [...new Set(text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];

/**
 * Comma-separated photo paths. Keeps the typed text (so a trailing comma
 * isn't eaten) and re-syncs when the list changes from outside (a colour row
 * above was removed).
 */
function ExtraPhotosInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string[];
  onChange: (images: string[]) => void;
}) {
  const [text, setText] = useState(value.join(", "));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (splitPaths(text).join("|") !== value.join("|")) setText(value.join(", "));
  }
  return (
    <input
      aria-label={label}
      className={`${inputClass} order-last col-span-3 !py-1.5 sm:col-span-4`}
      maxLength={2000}
      placeholder="Extra photos (optional): /products/name-back.jpg, /products/name-detail.jpg"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(splitPaths(e.target.value));
      }}
    />
  );
}

/**
 * Tap sizes to mark them sold out, per colour (plus an "All colours" row
 * when there are several). Shoppers see these crossed out and checkout
 * refuses them.
 */
function SoldOutPicker({
  sizes,
  colors,
  soldOut,
  onToggle,
  onClear,
}: {
  sizes: string[];
  colors: { name: string; hex: string }[];
  soldOut: string[];
  onToggle: (keys: string[]) => void;
  onClear: () => void;
}) {
  const sizeList = sizes.length ? sizes : [ONE_SIZE];
  const rows = colors.length ? colors : [{ name: "", hex: "" }];
  const marked = new Set(soldOut);
  const count = cleanSoldOut(soldOut, sizes, colors).length;

  const chip = (out: boolean) =>
    `min-w-12 rounded-[2px] border px-2.5 py-1.5 text-xs font-medium tabular-nums transition ${
      out ? "slash border-wine/40 bg-wine/5 text-wine/70" : "border-parchment bg-surface hover:border-ink/50"
    }`;

  return (
    <div className="rounded-2xl border border-parchment p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-widest text-ink-soft">Sold-out sizes</p>
        {count > 0 && (
          <button type="button" onClick={onClear} className="text-xs uppercase tracking-widest text-gold-dark hover:underline">
            Clear all
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        Tap a size to mark it sold out. Shoppers see it crossed out and can&rsquo;t order it. Tap it again when it&rsquo;s back.
      </p>

      <div className="mt-3 space-y-3">
        {colors.length > 1 && (
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-ink">All colours</p>
            <div className="flex flex-wrap gap-1.5">
              {sizeList.map((s) => {
                const keys = colors.map((c) => variantKey(s, c.name));
                const out = keys.every((k) => marked.has(k));
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={out}
                    title={out ? `${s} is sold out in every colour. Tap to bring it back.` : `Mark ${s} sold out in every colour`}
                    onClick={() => onToggle(keys)}
                    className={chip(out)}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {rows.map((c, i) => (
          <div key={`${c.name}-${i}`}>
            {c.name && (
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
                <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                {c.name}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {sizeList.map((s) => {
                const key = variantKey(s, c.name);
                const out = marked.has(key);
                const label = `${s}${c.name ? ` in ${c.name}` : ""}`;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={out}
                    title={out ? `${label} is sold out. Tap to bring it back.` : `Mark ${label} sold out`}
                    onClick={() => onToggle([key])}
                    className={chip(out)}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-ink-soft">
        {count > 0 ? `${count} marked sold out.` : "Everything is in stock."}
      </p>
    </div>
  );
}
