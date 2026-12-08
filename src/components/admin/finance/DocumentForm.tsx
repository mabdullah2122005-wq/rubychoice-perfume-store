"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DOCUMENT_KINDS, type DocumentKind } from "@/lib/finance-shared";
import { callApi, statusClass, uploadFile } from "./client-utils";

/** Save a business paper: partnership agreement, supplier invoice, licence… */
export default function DocumentForm({ today }: { today: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<DocumentKind>("AGREEMENT");
  const [date, setDate] = useState(today);
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<{ id: string; name: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setUploading(true);
    setStatus(null);
    const res = await uploadFile(f);
    setUploading(false);
    if (res.ok) {
      setFile({ id: res.id, name: res.name });
      if (!title) setTitle(res.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " "));
    } else setStatus({ kind: "error", text: res.error });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file && !link.trim()) {
      setStatus({ kind: "error", text: "Attach a file or paste a link (e.g. Google Drive)." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = await callApi("/api/admin/finance/documents", "POST", { title, kind, date, link: link.trim(), notes, fileId: file?.id ?? null });
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: "error", text: res.error });
      return;
    }
    setStatus({ kind: "ok", text: "Document saved." });
    setTitle("");
    setLink("");
    setNotes("");
    setFile(null);
    router.refresh();
  }

  const label = "mb-1 block text-xs text-ink-soft";
  return (
    <form onSubmit={submit} className="card-panel space-y-4 p-5 text-sm">
      <h2 className="font-serif text-xl">Add a document</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="doc-title" className={label}>Title</label>
          <input id="doc-title" className="field !py-2" required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Partnership agreement" />
        </div>
        <div>
          <label htmlFor="doc-kind" className={label}>Type</label>
          <select id="doc-kind" className="field !py-2" value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)}>
            {Object.entries(DOCUMENT_KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="doc-date" className={label}>Date</label>
          <input id="doc-date" type="date" className="field !py-2" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="doc-link" className={label}>Link (optional)</label>
          <input id="doc-link" type="url" className="field !py-2" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/…" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="doc-notes" className={label}>Notes (optional)</label>
          <input id="doc-notes" className="field !py-2" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Signed by all 3 partners" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {file ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-cream-dark px-3 py-1 text-xs">
            📎 {file.name}
            <button type="button" onClick={() => setFile(null)} className="text-wine hover:underline">
              remove
            </button>
          </span>
        ) : (
          <label className="btn-outline cursor-pointer !px-3 !py-1.5 !text-[10px]">
            {uploading ? "Uploading…" : "Upload file"}
            <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={uploading} />
          </label>
        )}
        <span className="text-[11px] text-ink-soft">PDF or photo, up to 4 MB. For bigger files, paste a Google Drive link.</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || uploading} className="btn-dark !px-5 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Save document"}
        </button>
        {status && (
          <p role="status" className={`text-xs ${statusClass(status.kind)}`}>
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
