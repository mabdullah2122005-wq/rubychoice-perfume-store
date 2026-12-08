// Small helpers shared by the finance forms (browser side).

export type ApiResult = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

/** JSON request to an admin API route; turns any failure into a readable message. */
export async function callApi(url: string, method: string, body?: unknown): Promise<ApiResult> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const first = data?.fields ? Object.values(data.fields as Record<string, string[]>)[0]?.[0] : null;
      return { ok: false, error: first || data?.error || "Something went wrong. Nothing was saved." };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Network error. Nothing was saved." };
  }
}

/** Uploads a receipt/document; returns its stored id. */
export async function uploadFile(file: File): Promise<{ ok: true; id: string; name: string } | { ok: false; error: string }> {
  if (file.size > 4 * 1024 * 1024) return { ok: false, error: "That file is over 4 MB. Take a smaller photo or compress the PDF." };
  const form = new FormData();
  form.append("file", file);
  try {
    const res = await fetch("/api/admin/finance/files", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data?.error || "Could not upload the file." };
    return { ok: true, id: data.file.id, name: data.file.name };
  } catch {
    return { ok: false, error: "Network error while uploading." };
  }
}

/** "12,500.50" typed in rupees → paisa (NaN for nonsense). */
export const rupeesToCents = (s: string) => {
  const v = Number(String(s).replace(/[,\s]/g, ""));
  return Number.isFinite(v) ? Math.round(v * 100) : NaN;
};

/** Paisa → what goes back into a rupee input ("12500" or "12500.5"). */
export const centsToRupees = (cents: number | null | undefined) =>
  cents === null || cents === undefined ? "" : String(cents / 100);

export const statusClass = (kind: "ok" | "error") => (kind === "ok" ? "text-emerald-800" : "text-wine");
