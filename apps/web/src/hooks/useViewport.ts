"use client";

import { useEffect, useState } from "react";

export type Viewport = "mobile" | "tablet" | "desktop";

const MOBILE_QUERY = "(max-width: 768px)";
const TABLET_QUERY = "(min-width: 769px) and (max-width: 1024px)";

/**
 * Three-tier responsive hook (mobile / tablet / desktop).
 *
 * SSR-safe: starts as `desktop` so server-rendered markup matches the
 * desktop variant, then swaps after mount in a single re-render.
 *
 * Use this to drive layout decisions in components that need different
 * variants per breakpoint (e.g., HorizontalGallery vs HorizontalGalleryMobile).
 * Tablet collapses into the mobile gallery — the GSAP horizontal pin
 * jitters on touch devices and the vertical layout is more legible.
 */
export function useViewport(): Viewport {
  const [vp, setVp] = useState<Viewport>("desktop");

  useEffect(() => {
    const mobile = window.matchMedia(MOBILE_QUERY);
    const tablet = window.matchMedia(TABLET_QUERY);
    const update = () => {
      if (mobile.matches) setVp("mobile");
      else if (tablet.matches) setVp("tablet");
      else setVp("desktop");
    };
    update();
    mobile.addEventListener("change", update);
    tablet.addEventListener("change", update);
    return () => {
      mobile.removeEventListener("change", update);
      tablet.removeEventListener("change", update);
    };
  }, []);

  return vp;
}
