"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DeleteButton from "./DeleteButton";

type AreaInfo = { key: string; label: string; note: string };
type Member = { id: string; name: string; email: string; areas: string[]; since: string };

async function send(url: string, method: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    const first = data?.fields ? Object.values(data.fields as Record<string, string[]>)[0]?.[0] : null;
    return first || data?.error || "Something went wrong.";
  } catch {
    return "Network error. Nothing was saved.";
  }
}

function AreaPicker({ areas, value, onChange, idPrefix }: { areas: AreaInfo[]; value: string[]; onChange: (v: string[]) => void; idPrefix: string }) {
  return (
    <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
      {areas.map((a) => {
        const id = `${idPrefix}-${a.key}`;
        const on = value.includes(a.key);
        return (
          <label key={a.key} htmlFor={id} className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              id={id}
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[#7a1f33]"
              checked={on}
              onChange={() => onChange(on ? value.filter((k) => k !== a.key) : [...value, a.key])}
            />
            <span>
              {a.label}
              <span className="block text-[11px] leading-snug text-ink-soft">{a.note}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

function MemberRow({ m, areas }: { m: Member; areas: AreaInfo[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(m.areas);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const labels = areas.filter((a) => m.areas.includes(a.key)).map((a) => a.label);

  async function save() {
    setBusy(true);
    setError(null);
    const err = await send(`/api/admin/staff/${m.id}`, "PATCH", { areas: value });
    setBusy(false);
    if (err) return setError(err);
    setEditing(false);
    router.refresh();
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{m.name}</p>
          <p className="text-xs text-ink-soft">
            {m.email} · since {m.since}
          </p>
          {!editing && <p className="mt-1.5 text-xs text-ink">Can open: {labels.join(", ") || "nothing"}</p>}
        </div>
        <div className="flex items-center gap-4">
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setValue(m.areas);
                setEditing(true);
              }}
              className="text-xs uppercase tracking-wider text-gold-dark hover:underline">
              Edit access
            </button>
          )}
          <DeleteButton
            url={`/api/admin/staff/${m.id}`}
            label="Remove"
            confirmText={`Remove ${m.name}'s admin access? Their account stays as a normal customer account.`}
          />
        </div>
      </div>
      {editing && (
        <div className="mt-3 rounded-md border border-parchment bg-cream/40 p-4">
          <AreaPicker areas={areas} value={value} onChange={setValue} idPrefix={`edit-${m.id}`} />
          <div className="mt-3 flex items-center gap-3">
            <button type="button" disabled={busy || value.length === 0} onClick={save} className="btn-dark !px-4 !py-2 !text-[10px] disabled:opacity-50">
              {busy ? "Saving…" : "Save access"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setValue(m.areas);
                setError(null);
              }}
              className="text-xs text-ink-soft hover:underline"
            >
              Cancel
            </button>
          </div>
          {error && <p role="alert" className="mt-2 text-xs text-wine">{error}</p>}
        </div>
      )}
    </li>
  );
}

export default function StaffManager({ members, areas }: { members: Member[]; areas: AreaInfo[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [picked, setPicked] = useState<string[]>(["orders"]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    const err = await send("/api/admin/staff", "POST", { name, email, password, areas: picked });
    setBusy(false);
    if (err) return setStatus({ kind: "error", text: err });
    setStatus({ kind: "ok", text: `${name} can now sign in at /login and open the admin.` });
    setName("");
    setEmail("");
    setPassword("");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="card-panel">
        <div className="border-b border-parchment px-5 py-3.5">
          <h2 className="text-sm font-medium">Team</h2>
        </div>
        {members.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-soft">No staff yet. Only you can open the admin.</p>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {members.map((m) => (
              <MemberRow key={m.id} m={m} areas={areas} />
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={add} className="card-panel space-y-4 p-5 text-sm">
        <div>
          <h2 className="text-sm font-medium">Add a staff member</h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            If they already have a customer account with this email, it&apos;s upgraded and their own password still works.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="st-name" className="mb-1 block text-xs text-ink-soft">Name</label>
            <input id="st-name" className="field !py-2" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="st-email" className="mb-1 block text-xs text-ink-soft">Email (their login)</label>
            <input id="st-email" type="email" className="field !py-2" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="st-pass" className="mb-1 block text-xs text-ink-soft">Password for a new account</label>
            <input
              id="st-pass"
              type="password"
              className="field !py-2"
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 10 characters"
            />
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-xs text-ink-soft">What can they open?</legend>
          <AreaPicker areas={areas} value={picked} onChange={setPicked} idPrefix="new" />
        </fieldset>
        <p className="text-xs text-ink-soft">Settings, staff and opening/closing the store always stay owner-only.</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy || picked.length === 0} className="btn-dark !px-4 !py-2 !text-[10px] disabled:opacity-50">
            {busy ? "Adding…" : "Add staff member"}
          </button>
          {status && (
            <p role="status" className={`text-xs ${status.kind === "ok" ? "text-emerald-800" : "text-wine"}`}>
              {status.text}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
