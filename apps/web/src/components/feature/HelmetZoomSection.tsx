"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HeroCursorReveal } from "./HeroCursorReveal";

gsap.registerPlugin(ScrollTrigger);

// Same constants as HeroBackground — keep in sync
const HELMET_X_BASE = 360;
const HELMET_Y_BASE = 100;
const HELMET_SIZE_BASE = 740;
const REF_W = 1440;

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
      const s = w / REF_W;
      const vx = ((HELMET_X_BASE + HELMET_SIZE_BASE / 2) * s) / w * 100;
      const vy = ((HELMET_Y_BASE + HELMET_SIZE_BASE * 0.36) * s) / h * 100;
      heroEl.style.transformOrigin = `${vx.toFixed(1)}% ${vy.toFixed(1)}%`;
    };

    updateOrigin();
    window.addEventListener("resize", updateOrigin);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scrollEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2,
        },
      });

      // 1. Fade out logos and creature cursor
      tl.to(".hero-logo, .hero-logo-center, .creature-wrapper", {
        opacity: 0,
        y: -60,
        duration: 1.5,
      }, 0);

      // 2. Massive zoom on the hero wrapper (visor focus)
      tl.to(heroEl, {
        scale: 35,
        ease: "power2.in",
        duration: 4,
      }, 0);

      // 3. Video fades in while helmet is still zooming
      tl.to(".helmet-zoom-video-wrap", {
        opacity: 1,
        scale: 1,
        duration: 2,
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

    return () => {
      window.removeEventListener("resize", updateOrigin);
      ctx.revert();
      videoSt.kill();
    };
  }, []);

  return (
    <div className="helmet-zoom-scroll" ref={scrollRef}>
      <div className="helmet-zoom-sticky">
        {/* Video layer — underneath */}
        <div className="helmet-zoom-video-wrap">
          <video
            ref={videoRef}
            className="helmet-zoom-video"
            src="/videos/cockpit.mp4"
            muted
            loop
            playsInline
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
