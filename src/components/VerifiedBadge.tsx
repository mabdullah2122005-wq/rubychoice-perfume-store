/** Small "Verified buyer" mark for reviews by customers who ordered the item. */
export default function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-gold-dark ${className}`}
      title="This customer ordered this product from Ruby Choice"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="var(--color-cream)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Verified buyer
    </span>
  );
}
