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

// object-position X of the pilot image (.hero-bg-image) within .hero-bg-frame.
// 0.5 = center (default). Values >0.5 shift the visible crop to the right,
// which moves the pilot visually to the LEFT on screen (and vice versa).
// Keep in sync with the `object-position` CSS in globals.css.
export const OBJECT_POSITION_X = 0.5;
export const MOBILE_OBJECT_POSITION_X = 0.515;

export function isMobileLayout() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`).matches;
}

export function computeHelmetPlacement(containerW: number, containerH: number) {
  const contAR = containerW / containerH;
  const coverByHeight = contAR <= SRC_IMG_AR;
  const coverW = coverByHeight ? containerH * SRC_IMG_AR : containerW;
  const useMobile = isMobileLayout();
  const objectPositionX = useMobile ? MOBILE_OBJECT_POSITION_X : OBJECT_POSITION_X;
  const coverOffsetX = (containerW - coverW) * objectPositionX;
  const frameX = coverOffsetX + FACE_NX * coverW;
  const frameSize = FACE_NSIZE * coverW;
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
