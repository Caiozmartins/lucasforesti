"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HeroCursorReveal } from "./HeroCursorReveal";

gsap.registerPlugin(ScrollTrigger);

// Same constants as HeroBackground — keep in sync
const SRC_IMG_AR = 1792.5 / 1344;
const FACE_NX = 0.23684;
const FACE_NSIZE = 0.5409;
const FRAME_SCALE = 0.95;
const FRAME_TRANSLATE_VH = 0.10;
const MOBILE_FRAME_SCALE = 1;
const MOBILE_FRAME_TRANSLATE_VH = 0.18;
const MOBILE_BREAKPOINT_PX = 1024;

function isMobileLayout() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`).matches;
}

function computeHelmetPlacement(containerW: number, containerH: number) {
  const contAR = containerW / containerH;
  const coverByHeight = contAR <= SRC_IMG_AR;
  const coverW = coverByHeight ? containerH * SRC_IMG_AR : containerW;
  const coverOffsetX = (containerW - coverW) / 2;
  const frameX = coverOffsetX + FACE_NX * coverW;
  const frameSize = FACE_NSIZE * coverW;
  // Critério segue o CSS (matchMedia) em vez de aspect ratio. Mantém JS
  // alinhado com a media query do globals.css.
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

export function HelmetZoomSection() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    const heroEl = heroRef.current;
    const videoEl = videoRef.current;
    if (!scrollEl || !heroEl || !videoEl) return;

    // Compute transform-origin to focus zoom on visor center
    const updateOrigin = () => {
      const w = heroEl.offsetWidth;
      const h = heroEl.offsetHeight;
      const hp = computeHelmetPlacement(w, h);
      const vx = (hp.x + hp.size / 2) / w * 100;
      const vy = (hp.y + hp.size * 0.36) / h * 100;
      heroEl.style.transformOrigin = `${vx.toFixed(1)}% ${vy.toFixed(1)}%`;
    };

    updateOrigin();
    window.addEventListener("resize", updateOrigin);

    // Preload video
    videoEl.preload = "auto";
    videoEl.load();

    const ctx = gsap.context(() => {
      // Wipe any inline styles left by previous instances (StrictMode/HMR)
      // BEFORE the timeline captures "from" values. Without this, a re-mount
      // while scrolled-down would capture the faded-out state as the natural
      // "from", and the reverse would leave logos/hero stuck invisible when
      // scrolling back to top. clearProps:"all" lets the CSS defaults rule.
      gsap.set(
        [
          ".hero-logo",
          ".hero-logo-center",
          ".creature-wrapper",
          ".hero-giphy",
          heroEl,
          ".helmet-zoom-video-wrap",
        ],
        { clearProps: "all" }
      );

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scrollEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5, // Mais responsivo, menos lag
          // Recalc tween "from" values + boundaries on every refresh, so late
          // layout changes (image loads, dynamic siblings) don't desync the
          // reversal.
          invalidateOnRefresh: true,
        },
      });

      // 1. Fade out logos and creature cursor
      tl.to(".hero-logo, .hero-logo-center, .creature-wrapper, .hero-giphy", {
        opacity: 0,
        y: -60,
        duration: 1.5,
      }, 0);

      // 2. Massive zoom on the hero wrapper (visor focus)
      tl.to(heroEl, {
        scale: 35,
        ease: "power2.in",
        duration: 4,
        force3D: true,
      }, 0);

      // 3. Video fades in while helmet is still zooming
      tl.to(".helmet-zoom-video-wrap", {
        opacity: 1,
        scale: 1,
        duration: 2,
        force3D: true,
      }, "-=2.5");

      // 4. Hero fades out to reveal clean video
      tl.to(heroEl, {
        opacity: 0,
        duration: 0.5,
      }, "-=0.8");
    });

    // Play/pause video based on scroll position
    const videoSt = ScrollTrigger.create({
      trigger: scrollEl,
      start: "top top",
      onEnter: () => videoEl.play(),
      onLeaveBack: () => videoEl.pause(),
    });

    // Refresh ScrollTrigger after late layout changes:
    // - Images loading (3.svg in HeroCursorReveal, etc.)
    // - Sibling components changing document height after this useEffect runs
    // - Web fonts settling
    const refreshScrollTrigger = () => ScrollTrigger.refresh();
    if (document.readyState === "complete") {
      requestAnimationFrame(refreshScrollTrigger);
    } else {
      window.addEventListener("load", refreshScrollTrigger);
    }
    const refreshTimer = window.setTimeout(refreshScrollTrigger, 800);

    // Watch for body height changes (catches dynamically-mounted siblings).
    const bodyResizeObserver = new ResizeObserver(() => {
      ScrollTrigger.refresh();
    });
    bodyResizeObserver.observe(document.body);

    return () => {
      window.removeEventListener("resize", updateOrigin);
      window.removeEventListener("load", refreshScrollTrigger);
      window.clearTimeout(refreshTimer);
      bodyResizeObserver.disconnect();
      ctx.revert();
      videoSt.kill();
    };
  }, []);

  return (
    <div className="helmet-zoom-scroll" ref={scrollRef}>
      <div className="helmet-zoom-sticky">
        {/* Video layer — underneath.
         * suppressHydrationWarning: some Chrome extensions inject a class
         * (e.g. "js-parse-...") on <video> elements before React hydrates,
         * causing a className mismatch. This flag only suppresses warnings
         * one level deep, so real hydration bugs in children still surface. */}
        <div className="helmet-zoom-video-wrap">
          <video
            ref={videoRef}
            className="helmet-zoom-video"
            src="/videos/cockpit.mp4"
            muted
            loop
            playsInline
            suppressHydrationWarning
          />
        </div>

        {/* Hero layer — zooms and fades out */}
        <div className="helmet-zoom-hero" ref={heroRef}>
          <HeroCursorReveal />
        </div>
      </div>
    </div>
  );
}
