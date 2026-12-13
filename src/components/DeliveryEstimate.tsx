"use client";

import { useEffect, useState } from "react";

// Delivery promise from site.deliveryNote: 2–4 working days (Sundays off).
const MIN_DAYS = 2;
const MAX_DAYS = 4;

/** Today's date in Pakistan as a plain calendar day (UTC midnight). */
function pakistanToday(): Date {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date()).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function addWorkingDays(from: Date, days: number): Date {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0) left--; // skip Sundays
  }
  return d;
}

const fmt = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(d);

/**
 * "Order today, delivered between Tue 16 Dec and Thu 18 Dec". Worked out in
 * the browser, because the page is pre-built and served for days.
 */
export default function DeliveryEstimate() {
  const [range, setRange] = useState<string | null>(null);

  useEffect(() => {
    const today = pakistanToday();
    setRange(`${fmt(addWorkingDays(today, MIN_DAYS))} and ${fmt(addWorkingDays(today, MAX_DAYS))}`);
  }, []);

  return (
    <p className="mt-1 flex min-h-[1.25rem] items-center gap-2 text-xs text-ink-soft">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
        <circle cx="7" cy="17.5" r="1.6" />
        <circle cx="17.5" cy="17.5" r="1.6" />
      </svg>
      {range ? (
        <span>
          Order today, delivered between <span className="text-ink">{range}</span>
        </span>
      ) : (
        <span>Delivered in 2–4 working days</span>
      )}
    </p>
  );
}
