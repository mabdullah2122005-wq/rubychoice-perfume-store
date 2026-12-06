"use client";

export default function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn-dark !px-5 !py-2.5">
      {label}
    </button>
  );
}
