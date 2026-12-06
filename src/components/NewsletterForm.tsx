"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState("error");
        setMessage(data.error ?? "Something went wrong.");
        return;
      }
      setState("done");
      setMessage("You're in! Use code WELCOME10 at checkout for 10% off (minimum order applies).");
      setEmail("");
    } catch {
      setState("error");
      setMessage("Network error — please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex max-w-sm flex-wrap gap-2 sm:flex-nowrap">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        maxLength={254}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className="field min-w-0 flex-1"
      />
      <button
        type="submit"
        disabled={state === "loading"}
        className="whitespace-nowrap rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-gold-dark disabled:opacity-50"
      >
        {state === "loading" ? "…" : "Get 10% off"}
      </button>
      {message && (
        <p
          className={`w-full text-xs ${state === "error" ? "text-wine" : "font-medium text-gold-dark"}`}
          role="status"
        >
          {message}
        </p>
      )}
    </form>
  );
}
