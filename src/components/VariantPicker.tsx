"use client";

import { useMemo, useRef, useState } from "react";
import { braGrid, colorSoldOut, firstAvailableColor, ONE_SIZE, sizeLabel, variantKey, type ColorOption } from "@/lib/catalog";

// Colour + size choice shared by the product page (ProductPurchase) and the
// product-card quick view (QuickView). Bras sized like "34C" get two rows,
// band then cup; everything else one row. Sizes/colours staff marked sold out
// (Product.soldOut) are crossed out and can't be picked.

export type PickerProduct = {
  colors: ColorOption[];
  sizes: string[];
  /** "size|colour" keys marked sold out. */
  soldOut: string[];
  stock: number;
};

export function useVariantPicker(product: PickerProduct, initialColor?: string) {
  const { colors, sizes } = product;
  const soldSet = useMemo(() => new Set(product.soldOut), [product.soldOut]);
  const grid = useMemo(() => braGrid(sizes), [sizes]);

  const linkedIdx = colors.findIndex((c) => c.name === initialColor);
  const [colorIdx, setColorIdx] = useState(linkedIdx >= 0 ? linkedIdx : firstAvailableColor(colors, sizes, soldSet));
  const onlyOneSize = sizes.length === 1;
  const [flatSize, setFlatSize] = useState<string>(onlyOneSize ? sizes[0] : "");
  const [band, setBand] = useState("");
  const [cup, setCup] = useState("");
  const [sizeError, setSizeError] = useState(false);
  const sizeRef = useRef<HTMLDivElement>(null);

  const color = colors[colorIdx] ?? colors[0];
  const colorName = color?.name ?? "";

  const isOut = (s: string, c = colorName) => soldSet.has(variantKey(s, c));
  const canBuy = (s: string | undefined, c = colorName): s is string => Boolean(s) && !isOut(s!, c);
  const colorNames = colors.length ? colors.map((c) => c.name) : [""];
  const soldOut = product.stock <= 0 || colorNames.every((c) => colorSoldOut(sizes, soldSet, c));
  const thisColorOut = !soldOut && colorSoldOut(sizes, soldSet, colorName);
  const bandOk = (b: string, c = colorName) => grid!.cups.some((x) => canBuy(grid!.sizeFor(b, x), c));
  const cupOk = (x: string) => (band ? canBuy(grid!.sizeFor(band, x)) : grid!.bands.some((b) => canBuy(grid!.sizeFor(b, x))));

  const size = grid ? (band && cup ? (grid.sizeFor(band, cup) ?? "") : "") : flatSize;
  const sizeReady = Boolean(size) && !isOut(size);
  const showSizes = !(onlyOneSize && sizes[0] === ONE_SIZE);

  function pickColor(i: number) {
    setColorIdx(i);
    const next = colors[i]?.name ?? "";
    // Drop a size choice that is sold out in the new colour.
    if (grid) {
      if (band && !bandOk(band, next)) {
        setBand("");
        setCup("");
      } else if (band && cup && !canBuy(grid.sizeFor(band, cup), next)) setCup("");
    } else if (flatSize && !onlyOneSize && isOut(flatSize, next)) setFlatSize("");
  }

  function pickBand(b: string) {
    setBand(b);
    if (cup && !canBuy(grid!.sizeFor(b, cup))) setCup("");
    setSizeError(false);
  }

  function pickCup(x: string) {
    setCup(x);
    setSizeError(false);
  }

  function pickFlat(s: string) {
    setFlatSize(s);
    setSizeError(false);
  }

  /** True when a buyable size is chosen; otherwise shows the error and scrolls to it. */
  function requireSize(): boolean {
    if (sizeReady) return true;
    setSizeError(true);
    sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  return {
    colors,
    sizes,
    soldSet,
    grid,
    colorIdx,
    color,
    colorName,
    band,
    cup,
    flatSize,
    size,
    sizeReady,
    soldOut,
    thisColorOut,
    showSizes,
    sizeError,
    sizeRef,
    isOut,
    bandOk,
    cupOk,
    pickColor,
    pickBand,
    pickCup,
    pickFlat,
    requireSize,
  };
}

export type VariantState = ReturnType<typeof useVariantPicker>;

/** Size button: dark when picked, crossed out when it can't be bought. */
function sizeButtonClass(selected: boolean, unavailable: boolean, error: boolean): string {
  const base = "min-w-12 rounded-[2px] border px-3 py-2.5 text-sm font-medium tabular-nums transition";
  if (unavailable) return `${base} slash cursor-not-allowed border-parchment bg-cream-dark/50 text-ink-soft/70`;
  if (selected) return `${base} border-ink bg-ink text-cream`;
  return `${base} ${error ? "border-wine/50 hover:border-ink" : "border-parchment hover:border-ink/60"}`;
}

/** "Colour: Black" + round swatches (crossed out when that colour is sold out). */
export function ColorPicker({ v }: { v: VariantState }) {
  if (v.colors.length === 0 || !v.color?.name) return null;
  return (
    <div>
      <p className="mb-2 text-sm">
        <span className="text-ink-soft">Colour:</span> <span className="font-medium">{v.color.name}</span>
        {v.thisColorOut && <span className="text-wine"> · Sold out</span>}
      </p>
      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Colour">
        {v.colors.map((c, i) => {
          const out = colorSoldOut(v.sizes, v.soldSet, c.name);
          return (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={i === v.colorIdx}
              aria-label={out ? `${c.name}, sold out` : c.name}
              title={out ? `${c.name} (sold out)` : c.name}
              onClick={() => v.pickColor(i)}
              className={`h-9 w-9 rounded-full border transition ${out ? "slash slash-swatch opacity-70" : ""} ${
                i === v.colorIdx ? "ring-2 ring-gold ring-offset-2 ring-offset-cream" : "border-ink/15 hover:scale-110"
              }`}
              style={{ backgroundColor: c.hex }}
            />
          );
        })}
      </div>
      {v.thisColorOut && <p className="mt-2 text-sm text-wine">Sold out in {v.color.name}. Please pick another colour.</p>}
    </div>
  );
}

/** "Size: 34C" + band/cup rows (bras) or one row of sizes, with a "Size guide" slot. */
export function SizePicker({ v, guide }: { v: VariantState; guide?: React.ReactNode }) {
  if (!v.showSizes) return null;
  const { grid, band, cup } = v;
  const hasCrossed = grid
    ? grid.bands.some((b) => !v.bandOk(b)) || grid.cups.some((x) => !v.cupOk(x))
    : v.sizes.some((s) => v.isOut(s));

  return (
    <div ref={v.sizeRef}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm">
          <span className="text-ink-soft">Size:</span>{" "}
          <span className="font-medium">
            {v.size ? sizeLabel(v.size) : grid ? (band ? `Band ${band}, now pick a cup` : "Pick band and cup") : "Select your size"}
          </span>
        </p>
        {guide}
      </div>

      {grid ? (
        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-ink-soft">Band (number)</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Band size">
              {grid.bands.map((b) => {
                const off = !v.bandOk(b);
                return (
                  <button
                    key={b}
                    type="button"
                    role="radio"
                    aria-checked={band === b}
                    aria-label={off ? `Band ${b}, sold out` : `Band ${b}`}
                    title={off ? `Band ${b} is sold out` : undefined}
                    disabled={off}
                    onClick={() => v.pickBand(b)}
                    className={sizeButtonClass(band === b, off, v.sizeError && !band)}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-ink-soft">Cup (letter)</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cup size">
              {grid.cups.map((x) => {
                const off = !v.cupOk(x);
                const why =
                  band && grid.sizeFor(band, x)
                    ? `Band ${band} · Cup ${x} is sold out`
                    : band
                      ? `No cup ${x} in band ${band}`
                      : `Cup ${x} is sold out`;
                return (
                  <button
                    key={x}
                    type="button"
                    role="radio"
                    aria-checked={cup === x}
                    aria-label={off ? `Cup ${x}, ${why}` : `Cup ${x}`}
                    title={off ? why : undefined}
                    disabled={off}
                    onClick={() => v.pickCup(x)}
                    className={sizeButtonClass(cup === x, off, v.sizeError && Boolean(band) && !cup)}
                  >
                    {x}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
          {v.sizes.map((s) => {
            const off = v.isOut(s);
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={v.flatSize === s}
                aria-label={off ? `${s}, sold out` : s}
                title={off ? `${s} is sold out` : undefined}
                disabled={off}
                onClick={() => v.pickFlat(s)}
                className={sizeButtonClass(v.flatSize === s, off, v.sizeError)}
              >
                {s}
              </button>
            );
          })}
        </div>
      )}

      {!v.soldOut && !v.thisColorOut && hasCrossed && (
        <p className="mt-2.5 flex items-center gap-2 text-xs text-ink-soft">
          <span
            className="slash inline-block h-4 w-6 rounded-[2px] border border-parchment bg-cream-dark/50 text-ink-soft/70"
            aria-hidden="true"
          />
          {grid ? "Crossed out = not available" : "Crossed out = sold out"}
        </p>
      )}
      {v.sizeError && (
        <p className="mt-2 text-sm text-wine" role="alert">
          {grid ? (band ? "Please pick your cup size." : "Please pick your band and cup size.") : "Please select your size."}
        </p>
      )}
    </div>
  );
}
