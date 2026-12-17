"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Nearest ancestor that scrolls vertically (null = the page itself). */
function scrollParent(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

/**
 * A vertical list the owner reorders by dragging the ⋮⋮ handle — with the
 * mouse or a finger (pointer events, so it works on phones too). Items swap
 * as the pointer passes the middle of the next one, and the page scrolls when
 * dragging near the top or bottom edge. Keyboard: focus the handle and use
 * ↑ / ↓. `renderItem` gets the handle to place in its row.
 */
export default function SortableList<T>({
  items,
  getKey,
  itemLabel,
  onMove,
  renderItem,
  className = "",
}: {
  items: T[];
  getKey: (item: T) => string;
  /** Spoken name of an item, e.g. "White". */
  itemLabel: (item: T, index: number) => string;
  onMove: (from: number, to: number) => void;
  renderItem: (item: T, index: number, handle: React.ReactNode, dragging: boolean) => React.ReactNode;
  className?: string;
}) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rows = useRef(new Map<string, HTMLDivElement>());
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const keys = useRef<string[]>(items.map(getKey));
  const pointerY = useRef(0);
  const pending = useRef(false);
  const focusAfter = useRef<string | null>(null);
  const frame = useRef(0);

  // After each render: the DOM matches the latest order again.
  useLayoutEffect(() => {
    keys.current = items.map(getKey);
    pending.current = false;
    if (focusAfter.current) {
      handles.current.get(focusAfter.current)?.focus();
      focusAfter.current = null;
    }
  });

  function moveTo(key: string, to: number) {
    const from = keys.current.indexOf(key);
    if (from < 0 || to === from || to < 0 || to >= keys.current.length) return;
    const next = [...keys.current];
    next.splice(to, 0, ...next.splice(from, 1));
    keys.current = next;
    pending.current = true;
    onMove(from, to);
  }

  /** Swap with the furthest neighbour whose middle the pointer has passed. */
  function follow(key: string) {
    if (pending.current) return;
    const list = keys.current;
    const from = list.indexOf(key);
    const y = pointerY.current;
    let to = from;
    for (let j = 0; j < list.length; j++) {
      if (j === from) continue;
      const r = rows.current.get(list[j])?.getBoundingClientRect();
      if (!r) continue;
      const mid = r.top + r.height / 2;
      if (j > from && y > mid) to = Math.max(to, j);
      if (j < from && y < mid) to = Math.min(to, j);
    }
    if (to !== from) moveTo(key, to);
  }

  // While dragging: follow the pointer on the whole window (the dragged row's
  // element can be moved in the page as the order changes, which would drop
  // pointer capture), scroll near the edges, swap rows as needed.
  useEffect(() => {
    if (!dragKey) return;
    const scroller = scrollParent(listRef.current);
    const onMove = (e: PointerEvent) => {
      pointerY.current = e.clientY;
    };
    const onEnd = () => setDragKey(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    const tick = () => {
      const y = pointerY.current;
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      const bottom = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight;
      const edge = 70;
      let dy = 0;
      if (y < top + edge) dy = -Math.ceil(((top + edge - y) / edge) * 14);
      else if (y > bottom - edge) dy = Math.ceil(((y - (bottom - edge)) / edge) * 14);
      if (dy) {
        if (scroller) scroller.scrollTop += dy;
        else window.scrollBy(0, dy);
      }
      follow(dragKey);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame.current);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
    // `follow` only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragKey]);

  return (
    <div ref={listRef} className={className}>
      {items.map((item, i) => {
        const key = getKey(item);
        const name = itemLabel(item, i);
        const dragging = key === dragKey;
        const handle = (
          <button
            type="button"
            ref={(el) => {
              if (el) handles.current.set(key, el);
              else handles.current.delete(key);
            }}
            aria-label={`Move ${name}: drag, or press the up and down arrow keys`}
            title="Drag to change the order"
            onPointerDown={(e) => {
              if (e.pointerType === "mouse" && e.button !== 0) return;
              e.preventDefault();
              pointerY.current = e.clientY;
              setDragKey(key);
            }}
            onKeyDown={(e) => {
              const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : null;
              if (to === null) return;
              e.preventDefault();
              focusAfter.current = key;
              moveTo(key, to);
            }}
            className={`flex h-8 w-7 shrink-0 touch-none select-none items-center justify-center rounded text-ink-soft transition hover:bg-cream-dark hover:text-ink focus-visible:outline-2 focus-visible:outline-gold ${
              dragging ? "cursor-grabbing bg-cream-dark text-ink" : "cursor-grab"
            }`}
          >
            <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">
              <circle cx="3" cy="3" r="1.5" />
              <circle cx="9" cy="3" r="1.5" />
              <circle cx="3" cy="9" r="1.5" />
              <circle cx="9" cy="9" r="1.5" />
              <circle cx="3" cy="15" r="1.5" />
              <circle cx="9" cy="15" r="1.5" />
            </svg>
          </button>
        );
        return (
          <div
            key={key}
            ref={(el) => {
              if (el) rows.current.set(key, el);
              else rows.current.delete(key);
            }}
            className={`rounded-md transition-shadow ${dragging ? "relative z-10 bg-surface shadow-lg ring-1 ring-gold/60" : ""}`}
          >
            {renderItem(item, i, handle, dragging)}
          </div>
        );
      })}
    </div>
  );
}
