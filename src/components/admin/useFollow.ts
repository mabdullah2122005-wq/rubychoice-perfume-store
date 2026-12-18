import { useState } from "react";

/**
 * useState for a form that starts from saved data. When the page refreshes
 * itself (LiveRefresh.tsx) and the saved data is different, the form follows
 * it, unless someone has already changed the form: then their version stays.
 */
export function useFollow<T>(saved: T) {
  const [value, setValue] = useState(saved);
  const [seen, setSeen] = useState(saved);
  if (JSON.stringify(saved) !== JSON.stringify(seen)) {
    setSeen(saved);
    if (JSON.stringify(value) === JSON.stringify(seen)) setValue(saved);
  }
  return [value, setValue] as const;
}
