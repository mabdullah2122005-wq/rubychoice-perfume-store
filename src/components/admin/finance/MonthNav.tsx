// Month switcher for finance pages (server-safe links, Pakistan-time months).
import Link from "@/components/admin/AdminLink";
import { monthLabel, shiftMonth } from "@/lib/finance-shared";

export default function MonthNav({
  month,
  current,
  href,
  first,
}: {
  month: string;
  current: string;
  href: (month: string) => string;
  /** Earliest month with records (older months have nothing to show). */
  first?: string | null;
}) {
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const canPrev = !first || prev >= shiftMonth(first, -1);
  const btn = "flex h-9 w-9 items-center justify-center rounded-full border border-parchment bg-surface text-ink hover:border-ink/40";
  return (
    <div className="flex items-center gap-2">
      {canPrev ? (
        <Link href={href(prev)} className={btn} aria-label={`Previous month (${monthLabel(prev)})`}>
          ←
        </Link>
      ) : (
        <span className={`${btn} opacity-30`} aria-hidden="true">←</span>
      )}
      <span className="min-w-[8.5rem] text-center text-sm font-medium">
        {monthLabel(month)}
        {month === current && <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-ink-soft">This month</span>}
      </span>
      {next <= current ? (
        <Link href={href(next)} className={btn} aria-label={`Next month (${monthLabel(next)})`}>
          →
        </Link>
      ) : (
        <span className={`${btn} opacity-30`} aria-hidden="true">→</span>
      )}
    </div>
  );
}
