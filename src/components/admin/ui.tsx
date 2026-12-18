// Shared back-office building blocks (server-safe: no hooks).
import Link from "@/components/admin/AdminLink";
import { STATUS_STYLES } from "@/lib/admin-utils";

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1.5 text-xs text-ink-soft hover:text-ink">
            <span aria-hidden="true">←</span> {back.label}
          </Link>
        )}
        <h1 className="font-serif text-[1.75rem] leading-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
  bodyClassName = "p-5",
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    // min-w-0: inside grids, wide tables scroll within the panel instead of
    // stretching the page on phones.
    <section className={`min-w-0 rounded-lg border border-parchment bg-surface ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-parchment px-5 py-3.5">
          <h2 className="text-[13px] font-medium">{title}</h2>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  change,
  unit = "%",
  downIsGood = false,
  href,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  /** Change vs the previous period (% or points); null = nothing to compare. */
  change?: number | null;
  unit?: "%" | " pts";
  /** e.g. cancellation rate: a fall is the good direction. "neutral" = no judgement. */
  downIsGood?: boolean | "neutral";
  href?: string;
  tone?: "alert";
}) {
  const good = change !== undefined && change !== null && (change === 0 || (change > 0) !== downIsGood);
  const neutral = downIsGood === "neutral";
  const body = (
    <div
      className={`h-full rounded-lg border bg-surface p-4 transition sm:p-5 ${
        tone === "alert" ? "border-wine/40" : "border-parchment"
      } ${href ? "hover:border-ink/30" : ""}`}
    >
      <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft">{label}</p>
      <p className="mt-2 text-2xl font-medium sm:text-[1.7rem]">{value}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-soft">
        {change !== undefined && change !== null && (
          <span className={`font-medium ${change === 0 || neutral ? "text-ink" : good ? "text-emerald-800" : "text-wine"}`}>
            {change > 0 ? "↑" : change < 0 ? "↓" : "→"} {Math.abs(change)}
            {unit}
          </span>
        )}
        {hint && <span>{hint}</span>}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
        STATUS_STYLES[status] ?? "bg-cream-dark text-ink-soft"
      }`}
    >
      {status.toLowerCase()}
    </span>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  /** `soldout` = solid claret, for "Sold out" / 0 in stock: meant to stand out. */
  tone?: "neutral" | "good" | "warn" | "bad" | "soldout";
}) {
  const tones = {
    neutral: "bg-cream-dark text-ink-soft font-medium",
    good: "bg-emerald-100 text-emerald-900 font-medium",
    warn: "bg-amber-100 text-amber-900 font-medium",
    bad: "bg-wine/10 text-wine font-medium",
    soldout: "bg-wine text-cream font-semibold",
  };
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Small product photo for admin tables. Always the clean photo: sold-out marks
 *  belong in the stock cell (StockMark), never over the picture. */
export function ProductThumb({ src }: { src: string }) {
  return (
    <span className="block h-12 w-9 shrink-0 overflow-hidden rounded bg-cream-dark">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
    </span>
  );
}

/** Stock cell for admin tables: solid "Sold out · 0" when nothing is left,
 *  "Low" at 5 or fewer, the colours that are sold out, and how many other
 *  sizes are at 0 (`gaps` = stockGaps() from lib/catalog.ts). */
export function StockMark({
  stock,
  gaps,
  children,
}: {
  stock: number;
  gaps: { colors: { name: string; hex: string }[]; sizes: number };
  children?: React.ReactNode;
}) {
  const outSizes = gaps.sizes;
  if (stock <= 0) {
    return (
      <span className="inline-flex flex-col items-start gap-0.5">
        <Pill tone="soldout">Sold out</Pill>
        <span className="text-[11px] font-medium tabular-nums text-wine">
          0 in stock{gaps.colors.length > 1 ? ` · all ${gaps.colors.length} colours` : ""}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <span className="inline-flex items-center gap-1.5">
        {children ?? <span className="tabular-nums">{stock}</span>}
        {stock <= 5 && <Pill tone="warn">Low</Pill>}
      </span>
      {gaps.colors.length > 0 && (
        <span className="flex max-w-[220px] flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-wine">
          <Pill tone="soldout">Sold out</Pill>
          {gaps.colors.map((c) => (
            <span key={c.name} className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} aria-hidden="true" />
              {c.name}
            </span>
          ))}
        </span>
      )}
      {outSizes > 0 && (
        <span className="text-[11px] text-wine">
          {outSizes} {gaps.colors.length > 0 ? "more " : ""}size{outSizes === 1 ? "" : "s"} at 0
        </span>
      )}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-ink-soft">{children}</p>;
}

/** Horizontally scrollable table wrapper with consistent cell styles. */
export function Table({ head, children, minWidth = 640 }: { head: React.ReactNode[]; children: React.ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-parchment text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-4 py-2.5 font-medium first:pl-5 last:pr-5">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-parchment/70 [&_td]:px-4 [&_td]:py-3 [&_td:first-child]:pl-5 [&_td:last-child]:pr-5">
          {children}
        </tbody>
      </table>
    </div>
  );
}

/** GET search box (works without JavaScript); keeps the other query params. */
export function SearchForm({
  action,
  q,
  placeholder,
  hidden = {},
}: {
  action: string;
  q?: string;
  placeholder: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} className="flex w-full max-w-md items-center gap-2">
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        className="field !py-2 text-sm"
        aria-label={placeholder}
      />
      <button type="submit" className="btn-dark !px-4 !py-2.5">
        Search
      </button>
    </form>
  );
}

export function Pagination({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-parchment px-5 py-3 text-sm">
      <span className="text-ink-soft">
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="btn-outline !px-3 !py-1.5">
            ← Prev
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="btn-outline !px-3 !py-1.5">
            Next →
          </Link>
        )}
      </div>
    </div>
  );
}

/** Horizontal bar list (sales by city, by category…). Values share one scale. */
export function BarList({
  rows,
  format,
}: {
  rows: { label: React.ReactNode; value: number; note?: string }[];
  format: (v: number) => string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (rows.length === 0) return <Empty>No data in this period yet.</Empty>;
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums">
              {format(r.value)}
              {r.note && <span className="ml-2 text-xs text-ink-soft">{r.note}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-cream-dark">
            <div className="h-full rounded-full bg-[#9b3550]" style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
