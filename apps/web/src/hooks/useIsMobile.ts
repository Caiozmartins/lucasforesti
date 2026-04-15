"use client";

import { useEffect, useState } from "react";

const MOBILE_QUERY = "(max-width: 768px)";

/**
 * Returns true when the viewport is mobile-sized (≤768px).
 *
 * SSR-safe: starts as `false` so server-rendered markup matches the desktop
 * variant. Updates after mount and on viewport changes. Components using this
 * hook will hydrate as desktop, then swap to mobile in a single re-render —
 * cheaper than the alternative (no hydration mismatch warnings).
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  return isMobile;
}
