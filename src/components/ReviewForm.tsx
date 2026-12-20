"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import StarRating from "./StarRating";
import { useSession } from "./SessionProvider";

type Existing = { rating: number; title: string; body: string } | null;

// The product page is pre-built for every visitor, so whether the shopper is
// signed in (and already reviewed this piece) is looked up in the browser.
export default function ReviewForm({ slug }: { slug: string }) {
  const router = useRouter();
  const { user } = useSession();
  const loggedIn = Boolean(user);
  const [existing, setExisting] = useState<Existing>(null);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch(`/api/products/${encodeURIComponent(slug)}/reviews?mine=1`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mine?: Existing } | null) => {
        const mine = data?.mine;
        if (cancelled || !mine) return;
        setExisting(mine);
        setRating(mine.rating);
        setTitle(mine.title);
        setBody(mine.body);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug, user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/products/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          title,
          body,
          ...(loggedIn ? {} : { name }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save your review.");
        return;
      }
      setDone(true);
      if (!loggedIn) {
        setName("");
        setTitle("");
        setBody("");
        setRating(5);
      }
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      <p className="font-serif text-lg">
        {existing ? "Update your review" : "Write a review"}
      </p>
      {!loggedIn && (
        <p className="text-xs text-ink-soft">
          No account needed — just add your name. Have one?{" "}
          <a href={`/login?next=/product/${slug}`} rel="nofollow" className="text-gold-dark underline">
            Sign in
          </a>{" "}
          to keep all your reviews together.
        </p>
      )}
      <StarRating value={rating} onChange={setRating} size={22} />
      {!loggedIn && (
        <input
          type="text"
          required
          minLength={2}
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="field"
          autoComplete="name"
        />
      )}
      <input
        type="text"
        required
        minLength={3}
        maxLength={80}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        className="field"
      />
      <textarea
        required
        minLength={10}
        maxLength={1000}
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="How's the fit and comfort? Which size did you order?"
        className="field"
      />
      {error && <p className="text-sm text-wine" role="alert">{error}</p>}
      {done && <p className="text-sm text-gold-dark" role="status">Thank you — your review is live.</p>}
      <button type="submit" disabled={busy} className="btn-primary !px-6 !py-2.5">
        {busy ? "Saving…" : existing ? "Update review" : "Publish review"}
      </button>
    </form>
  );
}
