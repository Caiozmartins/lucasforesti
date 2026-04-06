"use client";

import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { HeroHelmetColored } from "./HeroHelmetColored";
import { HeroHelmetWireframe } from "./HeroHelmetWireframe";
import { HeroPhoto } from "./HeroPhoto";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function HeroScene() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [maskPos, setMaskPos] = useState({ x: 0.5, y: 0.5 });
  const [isHovered, setIsHovered] = useState(false);
  const stackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateScroll = () => {
      const progress = clamp(window.scrollY / window.innerHeight, 0, 1.25);
      setScrollProgress(progress);
    };

    const updatePointer = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      setPointer({ x, y });
    };

    updateScroll();

    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("pointermove", updatePointer);

    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("pointermove", updatePointer);
    };
  }, []);

  const handleStackPointerEnter = useCallback((e: React.PointerEvent) => {
    if (!stackRef.current) return;
    const rect = stackRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMaskPos({ x, y });
    setIsHovered(true);
  }, []);

  const heroStyle = useMemo(
    () =>
      ({
        "--hero-progress": scrollProgress.toString(),
        "--pointer-x": pointer.x.toFixed(3),
        "--pointer-y": pointer.y.toFixed(3)
      }) as CSSProperties,
    [pointer.x, pointer.y, scrollProgress]
  );

  const stackStyle = useMemo(
    () =>
      ({
        "--mask-x": maskPos.x.toFixed(3),
        "--mask-y": maskPos.y.toFixed(3)
      }) as CSSProperties,
    [maskPos.x, maskPos.y]
  );

  return (
    <section className="hero-shell" id="top" style={heroStyle}>
      <div className="hero-sticky">
        <div className="hero-copy">
          <p className="hero-kicker">Stock Car • Formula • Brand Platform</p>
          <h1>
            Presenca de piloto.
            <br />
            Impacto de marca.
          </h1>
          <p className="hero-summary">
            Uma home desenhada para funcionar como narrativa vertical: performance na pista,
            imagem fora dela e um universo visual centrado no capacete.
          </p>
          <div className="hero-actions">
            <a className="button-primary" href="#manifesto">
              Entrar na experiencia
            </a>
            <a className="button-secondary" href="#partners">
              Ver proposta comercial
            </a>
          </div>
        </div>

        <div
          className={`hero-stack${isHovered ? " is-hovered" : ""}`}
          ref={stackRef}
          style={stackStyle}
          onPointerEnter={handleStackPointerEnter}
          onPointerLeave={() => setIsHovered(false)}
          aria-hidden
        >
          <div className="hero-orbit hero-orbit-helmet">
            <HeroHelmetWireframe />
            <HeroHelmetColored priority />
          </div>
          <div className="hero-orbit hero-orbit-photo">
            <HeroPhoto />
          </div>
        </div>

        <div className="hero-stats">
          <div>
            <span>01</span>
            <p>Hero com profundidade, troca de camadas e resposta ao cursor.</p>
          </div>
          <div>
            <span>02</span>
            <p>Scroll que apresenta capitulos, nao blocos isolados.</p>
          </div>
          <div>
            <span>03</span>
            <p>Espaco para calendario, parceiros e storytelling visual.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
