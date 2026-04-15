"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { CreatureCursor } from "./CreatureCursor";
import { HeroBackground } from "./HeroBackground";
import { useViewport } from "@/hooks/useViewport";
import { computeHelmetPlacement } from "@/utils/helmetPlacement";

type RevealState = "idle" | "locked" | "revealed";

export function HeroCursorReveal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const helmetRef = useRef<HTMLImageElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [revealState, setRevealState] = useState<RevealState>("idle");
  const viewport = useViewport();
  const isDesktop = viewport === "desktop";

  /* Scroll lock no <body> quando revealState === "locked".
   * iOS Safari nao respeita overflow:hidden direito, entao usamos o truque
   * do position:fixed salvando/restaurando scrollY — o unico jeito confiavel. */
  useEffect(() => {
    if (revealState !== "locked") return;
    const scrollY = window.scrollY;
    const body = document.body;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    body.classList.add("is-reveal-locked");
    return () => {
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      body.style.overflow = prev.overflow;
      body.classList.remove("is-reveal-locked");
      window.scrollTo(0, scrollY);
    };
  }, [revealState]);

  const handleTapLock = () => {
    setRevealState((s) => (s === "idle" ? "locked" : "idle"));
  };

  // Mobile: position 1.png statically over the face in 3.svg
  useEffect(() => {
    if (isDesktop) return;
    const el = helmetRef.current;
    const frame = bgRef.current;
    if (!el || !frame) return;

    const MOBILE_HELMET_SCALE = 0.92;
    const update = () => {
      const w = frame.offsetWidth;
      const h = frame.offsetHeight;
      const hp = computeHelmetPlacement(w, h);
      const size = hp.size * MOBILE_HELMET_SCALE;
      // Centraliza no ponto médio do rosto
      const cx = hp.x + hp.size / 2;
      const cy = hp.y + hp.size * 0.36;
      el.style.left = `${cx - size / 2 - size * 0.021}px`;
      el.style.top = `${cy - size / 2 - size * 0.145}px`;
      el.style.width = `${size}px`;
      el.style.display = "block";
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [isDesktop]);

  return (
    <section
      className={`hero-cursor-reveal${isLoaded ? " is-loaded" : ""}`}
      id="top"
      ref={containerRef}
    >
      <HeroBackground />

      {isDesktop && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/images/logoNomeAntigo.png"
          alt="Lucas Foresti"
          className="hero-logo"
        />
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/logo.svg"
        alt="Logo Lucas Foresti"
        className="hero-logo-center"
      />

      <div className="hero-bg-layer">
        <div className="hero-bg-frame" ref={bgRef}>
          <Image
            src="/images/3.svg"
            alt="Lucas Foresti"
            fill
            priority
            unoptimized
            className="hero-bg-image"
            onLoad={() => setIsLoaded(true)}
          />
          {/* Mobile: static helmet overlay (no WebGL) */}
          {!isDesktop && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={helmetRef}
              src="/images/1.png"
              alt=""
              style={{
                position: "absolute",
                zIndex: 2,
                height: "auto",
                display: "none",
                pointerEvents: "none",
              }}
            />
          )}
        </div>
      </div>

      {isDesktop && <CreatureCursor />}

      {isDesktop && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExMHNoMXd4bWtkMDBob2x3eTduOHl0eTdiM2NldzRobWNvaHhubTNncyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/TouZohbMPgU66Xilmx/giphy.gif"
          alt=""
          className="hero-giphy"
        />
      )}

      {!isDesktop && revealState !== "revealed" && (
        <button
          type="button"
          className={`hero-tap-lock${revealState === "locked" ? " is-locked" : ""}`}
          onClick={handleTapLock}
          aria-label={revealState === "idle" ? "Tap to lock and reveal" : "Tap to unlock"}
        >
          <span className="hero-tap-lock__label">
            {revealState === "idle" ? "TAP TO LOCK" : "TAP TO UNLOCK"}
          </span>
          <span className="hero-tap-lock__icon" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
              <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" />
              <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
              <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
            </svg>
          </span>
        </button>
      )}
    </section>
  );
}
