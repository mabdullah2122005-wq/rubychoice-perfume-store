"use client";

import { useId, useState } from "react";

/** localStorage flag: this browser has joined the list (WelcomeOffer stays away). */
export const NEWSLETTER_JOINED_KEY = "rc-newsletter-joined";

/** `dark` styles the form for use on the dark footer. */
export default function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const inputId = useId();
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
      try {
        localStorage.setItem(NEWSLETTER_JOINED_KEY, "1");
      } catch {
        // Private mode: the offer may show again, nothing more.
      }
      setMessage("You're in! Use code WELCOME10 at checkout for 10% off (minimum order applies).");
      setEmail("");
    } catch {
      setState("error");
      setMessage("Network error — please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex max-w-sm flex-wrap gap-2 sm:flex-nowrap">
      <label htmlFor={inputId} className="sr-only">
        Email address
      </label>
      <input
        id={inputId}
        type="email"
        required
        maxLength={254}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className={`field min-w-0 flex-1 ${dark ? "!border-cream/25 !bg-transparent !text-cream placeholder:!text-cream/50 focus:!border-cream/60" : ""}`}
      />
      <button
        type="submit"
        disabled={state === "loading"}
        className="whitespace-nowrap rounded-[2px] bg-gold px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white transition hover:bg-gold-dark disabled:opacity-50"
      >
        {state === "loading" ? "…" : "Get 10% off"}
      </button>
      {message && (
        <p
          className={`w-full text-xs ${
            state === "error" ? (dark ? "text-[#f3a7b5]" : "text-wine") : dark ? "text-cream" : "font-medium text-gold-dark"
          }`}
          role="status"
        >
          {message}
        </p>
      )}
    </form>
  );
}
