"use client";

import { useEffect } from "react";

interface CursorPosition {
  x: number;
  y: number;
}

/**
 * Tracks cursor position globally and exposes it via CSS custom properties:
 *   --cursor-x  → horizontal position in px
 *   --cursor-y  → vertical position in px
 *   --cursor-active → 1 when cursor is inside the viewport, 0 on leave
 *
 * Uses requestAnimationFrame to throttle DOM writes to ~60 fps.
 * On touch / reduced-motion devices the variables are set once (center)
 * and never updated, so the reveal mask stays centered or fully visible
 * depending on the CSS fallback.
 */
export function CursorTracker() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const isTouchOnly = isCoarsePointer || prefersReducedMotion;

    const root = document.documentElement;

    // Initial position → center of viewport
    const initial: CursorPosition = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    };
    root.style.setProperty("--cursor-x", `${initial.x}px`);
    root.style.setProperty("--cursor-y", `${initial.y}px`);
    root.style.setProperty("--cursor-active", "0");

    if (isTouchOnly) {
      // Touch devices: mark as active but never update → CSS will disable mask
      root.style.setProperty("--cursor-active", "1");
      root.dataset.cursorTouch = "true";
      return;
    }

    let mouseX = initial.x;
    let mouseY = initial.y;
    let rafId = 0;
    let needsUpdate = false;

    const writeVars = () => {
      root.style.setProperty("--cursor-x", `${mouseX}px`);
      root.style.setProperty("--cursor-y", `${mouseY}px`);
      needsUpdate = false;
    };

    const handlePointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!needsUpdate) {
        needsUpdate = true;
        rafId = requestAnimationFrame(writeVars);
      }
    };

    const handlePointerEnter = () => {
      root.style.setProperty("--cursor-active", "1");
    };

    const handlePointerLeave = () => {
      root.style.setProperty("--cursor-active", "0");
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerenter", handlePointerEnter);
    window.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerenter", handlePointerEnter);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return null;
}
