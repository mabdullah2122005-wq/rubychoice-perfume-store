import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { pageParam, param, type SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Empty, Pagination, SearchForm, Pill } from "@/components/admin/ui";
import DeleteButton from "@/components/admin/DeleteButton";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Inbox" };

const PER_PAGE = 30;

const when = (d: Date) =>
  d.toLocaleString("en-PK", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("inbox");
  const params = await searchParams;
  const q = param(params, "q");
  const page = pageParam(params);
  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
          { subject: { contains: q, mode: "insensitive" as const } },
          { message: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [messages, total] = await Promise.all([
    db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.contactMessage.count({ where }),
  ]);
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  return (
    <div>
      <PageHeader
        title="Inbox"
        subtitle={`Messages from the contact form. Reply by email, then delete them when done. Most customers also message on WhatsApp ${site.whatsapp.display}.`}
      />
      <Panel bodyClassName="">
        <div className="border-b border-parchment px-5 py-3">
          <SearchForm action="/admin/messages" q={q} placeholder="Name, email or words in the message" />
        </div>
        {messages.length === 0 ? (
          <Empty>{q ? "No messages match." : "Inbox zero. New contact-form messages appear here."}</Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {messages.map((m) => {
              const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}&body=${encodeURIComponent(`Hi ${m.name.split(" ")[0]},\n\n\n\n— ${site.name}\n\n> ${m.message.replace(/\n/g, "\n> ")}`)}`;
              return (
                <li key={m.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {m.subject}
                        {m.createdAt.getTime() > weekAgo && <Pill tone="warn">New</Pill>}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {m.name} · {m.email} · {when(m.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <a href={reply} className="text-xs uppercase tracking-wider text-gold-dark hover:underline">
                        Reply
                      </a>
                      <DeleteButton url={`/api/admin/messages/${m.id}`} confirmText={`Delete the message from ${m.name}?`} />
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">{m.message}</p>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => `/admin/messages?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} />
      </Panel>
    </div>
  );
}
