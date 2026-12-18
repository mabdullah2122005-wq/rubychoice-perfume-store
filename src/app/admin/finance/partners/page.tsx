import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { param, type SearchParams } from "@/lib/admin-data";
import { requireArea } from "@/lib/staff";
import { firstActivityMonth, getFinanceSettings, getPartners, partnerBalances } from "@/lib/finance";
import { dayKeyOf, formatShare, monthLabel, monthRange, PAYMENT_METHODS, type PaymentMethodKey } from "@/lib/finance-shared";
import { PageHeader, Panel, Empty, Pill } from "@/components/admin/ui";
import DeleteButton from "@/components/admin/DeleteButton";
import PartnerManager from "@/components/admin/finance/PartnerManager";
import CapitalForm from "@/components/admin/finance/CapitalForm";
import PartnerPrefs from "@/components/admin/finance/PartnerPrefs";

export const metadata = { title: "Partners" };

const fullDay = (d: Date) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).format(d);

export default async function PartnersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireArea("finance");
  const sp = await searchParams;
  const settings = await getFinanceSettings();
  const [partners, first, prefRows] = await Promise.all([
    getPartners(),
    firstActivityMonth(),
    db.partner.findMany({
      select: { id: true, name: true, email: true, emailOrders: true, emailMoney: true, emailStore: true, dailySummary: true, monthlyReport: true, active: true },
    }),
  ]);
  const { balances, monthly, unassignedProfitCents } = await partnerBalances(partners, settings.profitMethod);
  const selected = partners.find((p) => p.id === param(sp, "partner")) ?? null;
  const me = prefRows.find((p) => p.email === user.email.toLowerCase());
  const today = dayKeyOf(new Date());
  const defaultJoinedOn = first ? dayKeyOf(monthRange(first).start) : today;
  const activePartners = partners.filter((p) => p.active).map((p) => ({ id: p.id, name: p.name }));

  // Statement for one partner: every money movement, newest first.
  const statement = selected
    ? await (async () => {
        const [capital, paid] = await Promise.all([
          db.partnerTransaction.findMany({ where: { partnerId: selected.id }, orderBy: { date: "desc" } }),
          db.financeEntry.findMany({ where: { paidByPartnerId: selected.id, type: "EXPENSE" }, orderBy: { date: "desc" } }),
        ]);
        const rows = [
          ...capital.map((c) => ({
            id: c.id,
            date: c.date,
            text: c.kind === "CONTRIBUTION" ? "Put money into the business" : "Took money out",
            note: [PAYMENT_METHODS[c.method as PaymentMethodKey] ?? c.method, c.note].filter(Boolean).join(" · "),
            cents: c.kind === "CONTRIBUTION" ? c.amountCents : -c.amountCents,
            deleteUrl: `/api/admin/finance/capital/${c.id}`,
          })),
          ...paid.map((e) => ({
            id: e.id,
            date: e.date,
            text: `Paid a business expense: ${e.description}`,
            note: "From own pocket",
            cents: e.amountCents,
            deleteUrl: null as string | null,
          })),
        ];
        return rows.sort((a, b) => b.date.getTime() - a.date.getTime());
      })()
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/admin/finance", label: "Finance" }}
        title="Partners"
        subtitle="Each partner's share, the money they put in or took out, and what the business owes them."
      />

      {/* Balances */}
      {balances.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {balances
            .filter((b) => b.partner.active || b.balanceCents !== 0)
            .map((b) => (
              <Link
                key={b.partner.id}
                href={selected?.id === b.partner.id ? "/admin/finance/partners" : `/admin/finance/partners?partner=${b.partner.id}#statement`}
                className={`block rounded-lg border bg-surface p-5 transition hover:border-ink/30 ${selected?.id === b.partner.id ? "border-ink" : "border-parchment"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-xl">{b.partner.name}</p>
                  {b.partner.active ? (
                    <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-cream">{formatShare(b.partner.shareBps)}</span>
                  ) : (
                    <Pill>Inactive</Pill>
                  )}
                </div>
                <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-ink-soft">Account balance</p>
                <p className={`mt-1 text-[1.7rem] font-medium leading-tight ${b.balanceCents < 0 ? "text-wine" : ""}`}>{formatPrice(b.balanceCents)}</p>
                <dl className="mt-3 space-y-1 border-t border-parchment pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">Put in</dt>
                    <dd className="tabular-nums">+ {formatPrice(b.contributedCents)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">Paid for the business</dt>
                    <dd className="tabular-nums">+ {formatPrice(b.paidForBusinessCents)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">{b.profitShareCents < 0 ? "Share of losses" : "Share of profit"}</dt>
                    <dd className={`tabular-nums ${b.profitShareCents < 0 ? "text-wine" : ""}`}>
                      {b.profitShareCents < 0 ? "−" : "+"} {formatPrice(Math.abs(b.profitShareCents))}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-soft">Taken out</dt>
                    <dd className="tabular-nums">− {formatPrice(b.withdrawnCents)}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] text-gold">{selected?.id === b.partner.id ? "Hide statement" : "See full statement →"}</p>
              </Link>
            ))}
        </div>
      )}
      {balances.length > 0 && (
        <p className="-mt-3 px-1 text-[11px] leading-relaxed text-ink-soft">
          Balance = money put in + business bills paid from own pocket + share of profit − money taken out. It&apos;s what each partner would get back
          if the business paid everyone out today.
          {unassignedProfitCents !== 0 && ` ${formatPrice(unassignedProfitCents)} of profit from before the partners' start dates isn't split.`}
        </p>
      )}

      {/* Statement */}
      {selected && statement && (
        <Panel title={`${selected.name}'s statement`} className="scroll-mt-20" bodyClassName="">
          <div id="statement" />
          {statement.length === 0 && monthly.every((m) => !m.shares[selected.id]) ? (
            <Empty>No money records for {selected.name} yet.</Empty>
          ) : (
            <ul className="divide-y divide-parchment/70 text-sm">
              {statement.map((r) => (
                <li key={r.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="w-24 shrink-0 text-xs text-ink-soft">{fullDay(r.date)}</span>
                  <span className="min-w-0 flex-1">
                    {r.text}
                    {r.note && <span className="block text-xs text-ink-soft">{r.note}</span>}
                  </span>
                  <span className={`tabular-nums font-medium ${r.cents < 0 ? "text-wine" : "text-emerald-800"}`}>
                    {r.cents < 0 ? "−" : "+"} {formatPrice(Math.abs(r.cents))}
                  </span>
                  {r.deleteUrl && <DeleteButton url={r.deleteUrl} confirmText="Delete this record? All partners will be told." />}
                </li>
              ))}
              {[...monthly]
                .reverse()
                .filter((m) => m.shares[selected.id])
                .map((m) => (
                  <li key={m.key} className="flex items-center gap-4 bg-cream/50 px-5 py-2.5">
                    <span className="w-24 shrink-0 text-xs text-ink-soft">{monthLabel(m.key, true)}</span>
                    <span className="min-w-0 flex-1">
                      {m.shares[selected.id] < 0 ? "Share of the month's loss" : "Share of the month's profit"}
                      <span className="block text-xs text-ink-soft">Business net profit {formatPrice(m.netProfitCents)}</span>
                    </span>
                    <span className={`tabular-nums font-medium ${m.shares[selected.id] < 0 ? "text-wine" : "text-emerald-800"}`}>
                      {m.shares[selected.id] < 0 ? "−" : "+"} {formatPrice(Math.abs(m.shares[selected.id]))}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
      )}

      <CapitalForm partners={activePartners} today={today} defaultPartnerId={selected?.active ? selected.id : undefined} />

      {user.isOwner ? (
        <PartnerManager
          partners={partners.map((p) => ({ id: p.id, name: p.name, email: p.email, phone: p.phone, shareBps: p.shareBps, active: p.active, joinedOn: dayKeyOf(p.joinedAt) }))}
          defaultJoinedOn={defaultJoinedOn}
        />
      ) : (
        partners.length === 0 && (
          <Panel>
            <Empty>The owner hasn&apos;t added the partners yet.</Empty>
          </Panel>
        )
      )}

      {/* Email settings */}
      {(user.isOwner ? prefRows.filter((p) => p.active) : me ? [me] : []).length > 0 && (
        <Panel title={user.isOwner ? "Email settings for each partner" : "Your email settings"}>
          <div className="grid gap-6 md:grid-cols-3">
            {(user.isOwner ? prefRows.filter((p) => p.active) : [me!]).map((p) => (
              <PartnerPrefs
                key={p.id}
                partnerId={p.id}
                name={p.id === me?.id ? "you" : p.name}
                initial={{ emailOrders: p.emailOrders, emailMoney: p.emailMoney, emailStore: p.emailStore, dailySummary: p.dailySummary, monthlyReport: p.monthlyReport }}
              />
            ))}
          </div>
          <p className="mt-4 text-[11px] text-ink-soft">
            Whatever is switched off here still shows in the admin bell and the Activity page, so nobody misses anything.
          </p>
        </Panel>
      )}

      {user.isOwner &&
        partners
          .filter((p) => !p.active)
          .map((p) => (
            <p key={p.id} className="px-1 text-xs text-ink-soft">
              {p.name} is inactive.{" "}
              <DeleteButton url={`/api/admin/finance/partners/${p.id}`} confirmText={`Remove ${p.name} completely? Only works if they have no money records.`} label="Remove completely" />
            </p>
          ))}
    </div>
  );
}
