"use client";

import { useEffect, useState } from "react";

export type Viewport = "mobile" | "desktop";

const MOBILE_QUERY = "(max-width: 1024px)";

/**
 * Two-tier responsive hook (mobile / desktop).
 *
 * Breakpoint at 1024px — aligned with CSS media queries in globals.css
 * and the JS constant MOBILE_BREAKPOINT_PX in HeroBackground.
 *
 * SSR-safe: starts as `desktop` so server-rendered markup matches the
 * desktop variant, then swaps after mount in a single re-render.
 *
 * Listens for matchMedia `change` events so it reacts in real-time
 * when the viewport crosses 1024px (e.g. DevTools device toggle).
 */
export function useViewport(): Viewport {
  const [vp, setVp] = useState<Viewport>("desktop");

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const update = () => setVp(mql.matches ? "mobile" : "desktop");
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  return vp;
}
