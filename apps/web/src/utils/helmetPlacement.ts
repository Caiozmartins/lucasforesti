// Shared constants and computation for positioning the helmet (1.png) over the
// face in the pilot image (3.svg). Used by HeroBackground (WebGL), HelmetZoomSection
// (scroll zoom transform-origin), and HeroCursorReveal (mobile static overlay).

// Source image (3.svg) intrinsic aspect ratio
export const SRC_IMG_AR = 1792.5 / 1344;

// Face position in source image (normalized 0–1)
export const FACE_NX = 0.23684;
export const FACE_NSIZE = 0.5409;

// CSS transform on .hero-bg-frame, per breakpoint:
//   desktop: translateY(10vh) scale(0.95)
//   mobile (≤1024px): translateY(18vh)  ← no scale
// Keep these in sync with the .hero-bg-frame rules in globals.css.
export const FRAME_SCALE = 0.95;
export const FRAME_TRANSLATE_VH = 0.10;
export const MOBILE_FRAME_SCALE = 1;
export const MOBILE_FRAME_TRANSLATE_VH = 0.18;
export const MOBILE_BREAKPOINT_PX = 1024;

export function isMobileLayout() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`).matches;
}

export function computeHelmetPlacement(containerW: number, containerH: number) {
  const contAR = containerW / containerH;
  const coverByHeight = contAR <= SRC_IMG_AR;
  const coverW = coverByHeight ? containerH * SRC_IMG_AR : containerW;
  const coverOffsetX = (containerW - coverW) / 2;
  const frameX = coverOffsetX + FACE_NX * coverW;
  const frameSize = FACE_NSIZE * coverW;
  const useMobile = isMobileLayout();
  const scale = useMobile ? MOBILE_FRAME_SCALE : FRAME_SCALE;
  const translateVh = useMobile ? MOBILE_FRAME_TRANSLATE_VH : FRAME_TRANSLATE_VH;
  const cx = containerW / 2;
  const cy = containerH / 2;
  return {
    x: cx + (frameX - cx) * scale,
    y: cy - cy * scale + containerH * translateVh,
    size: frameSize * scale,
  };
}
