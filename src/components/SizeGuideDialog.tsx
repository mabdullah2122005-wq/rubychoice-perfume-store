"use client";

import Link from "next/link";
import { useRef } from "react";
import BraSizeCalculator from "./BraSizeCalculator";
import { BraChart, LetterChart } from "./SizeCharts";

/** "Size guide" link that opens the right chart in a modal (native <dialog>). */
export default function SizeGuideDialog({ kind }: { kind: "bra" | "letter" | "none" }) {
  const ref = useRef<HTMLDialogElement>(null);
  if (kind === "none") return null;

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="inline-flex items-center gap-1 text-xs font-medium text-gold-dark underline underline-offset-4 hover:text-gold"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M3 8h18v8H3z" />
          <path d="M7 8v3M11 8v4M15 8v3M19 8v4" />
        </svg>
        Size guide
      </button>
      <dialog
        ref={ref}
        aria-label="Size guide"
        className="m-auto max-h-[90vh] w-[min(720px,94vw)] overflow-y-auto rounded-2xl bg-cream p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-parchment bg-cream px-5 py-4">
          <p className="font-serif text-2xl">Size guide</p>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="rounded-full p-2 text-ink-soft hover:bg-cream-dark hover:text-ink"
            aria-label="Close size guide"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="space-y-6 p-5">
          {kind === "bra" ? (
            <>
              <BraSizeCalculator compact />
              <BraChart />
            </>
          ) : (
            <LetterChart />
          )}
          <p className="text-xs leading-relaxed text-ink-soft">
            Between sizes? For bras, choose the band that feels snug on the loosest hook. For panties
            and nightwear, pick the bigger size. Still unsure?{" "}
            <Link href="/size-guide" className="text-gold-dark underline">
              Read the full fitting guide
            </Link>{" "}
            or message us on WhatsApp.
          </p>
        </div>
      </dialog>
    </>
  );
}
