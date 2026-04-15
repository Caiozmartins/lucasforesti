"use client";

import { useEffect, useRef } from "react";

const ROWS = 9;
const PARTICLE_COUNT = ROWS * ROWS;

type Props = {
  /** Ativa a versao mobile: menor, oscilando horizontalmente sobre o capacete. */
  mobile?: boolean;
};

export function CreatureCursor({ mobile = false }: Props = {}) {
  const creatureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const creatureEl = creatureRef.current;
    if (!creatureEl) return;
    // Desktop: pula em telas touch (pointer coarse). Mobile: habilitado
    // explicitamente pelo prop — serve como hint visual de onde tocar.
    if (!mobile && window.matchMedia("(pointer: coarse)").matches) return;

    const container = creatureEl.closest(".hero-cursor-reveal") as HTMLElement | null;
    let destroyed = false;
    let cleanupFn: (() => void) | undefined;

    const init = async () => {
      const { animate, createTimeline, createTimer, stagger, utils } = await import("animejs");
      if (destroyed) return;

      const getCenter = () => {
        if (container) {
          const r = container.getBoundingClientRect();
          return { w: r.width * 0.5, h: r.height * 0.5 };
        }
        return { w: window.innerWidth * 0.5, h: window.innerHeight * 0.5 };
      };

      const viewport = getCenter();
      // Mobile: trava Y sobre o capacete (~25% acima do centro). Desktop: centro.
      const targetY = mobile ? -viewport.h * 0.25 : 0;
      // Comeca fora do capacete
      const cursor = { x: viewport.w * 0.9, y: -viewport.h * 0.9 };
      const grid: [number, number] = [ROWS, ROWS];
      const from = "center" as const;

      // Mobile: escala e tamanho bem menores pra hint discreto, nao invasivo
      const scaleStagger = mobile
        ? stagger([0.1, 0.35], { ease: "inQuad", grid, from })
        : stagger([2, 5], { ease: "inQuad", grid, from });
      const opacityStagger = stagger([1, 0.1], { grid, from });

      const particleEls = creatureEl.querySelectorAll<HTMLDivElement>(":scope > div");

      utils.set(creatureEl, {
        width: mobile ? "80px" : ROWS * 10 + "em",
        height: mobile ? "80px" : ROWS * 10 + "em",
        /* Reduz o font-size base da CSS (0.2vh → 0.06vh) — encolhe todas
         * as particulas e margens proporcionalmente, ja que a CSS usa em. */
        ...(mobile ? { fontSize: "0.06vh" } : {}),
      });

      utils.set(particleEls, {
        x: 0,
        y: 0,
        scale: scaleStagger,
        opacity: opacityStagger,
        background: stagger([95, 80], {
          grid,
          from,
          modifier: (v: number) => `hsla(210, 30%, ${v}%, 0.12)`,
        }),
        boxShadow: stagger([8, 1], {
          grid,
          from,
          modifier: (v: number) => `0px 0px ${utils.round(v, 0)}em 0px rgba(180, 210, 235, 0.08)`,
        }),
        zIndex: stagger([PARTICLE_COUNT, 1], { grid, from, modifier: utils.round(0) }),
      } as Parameters<typeof utils.set>[1]);

      const pulse = () => {
        animate(particleEls, {
          keyframes: [
            {
              scale: 5,
              opacity: 1,
              delay: stagger(90, { start: 1650, grid, from }),
              duration: 150,
            },
            {
              scale: scaleStagger,
              opacity: opacityStagger,
              ease: "inOutQuad",
              duration: 600,
            },
          ],
        } as Parameters<typeof animate>[1]);
      };

      const mainLoop = createTimer({
        frameRate: 15,
        onUpdate: () => {
          // Compartilha posição do cursor com outros componentes (ex: helmet reveal)
          if (container) {
            (container as any).__creatureCursorPos = {
              x: cursor.x + viewport.w,
              y: cursor.y + viewport.h,
            };
          }

          animate(particleEls, {
            x: cursor.x,
            y: cursor.y,
            delay: stagger(40, { grid, from }),
            duration: stagger(120, { start: 750, ease: "inQuad", grid, from }),
            ease: "inOut",
            composition: "blend",
          } as Parameters<typeof animate>[1]);
        },
      });

      // Primeiro: anima o cursor do canto superior direito até a posicao alvo
      const INTRO_DELAY = mobile ? 800 : 5000;
      const INTRO_DURATION = mobile ? 1100 : 2500;

      const introMove = createTimeline({ autoplay: true })
        .add(cursor, {
          x: 0,
          y: targetY,
          duration: INTRO_DURATION,
          ease: "inOutQuad",
          delay: INTRO_DELAY,
        } as Parameters<typeof animate>[1]);

      // Depois: movimento automático (mobile so horizontal, desktop x+y)
      const autoMove = createTimeline({ autoplay: false })
        .add(cursor, {
          x: mobile
            ? [-viewport.w * 0.15, viewport.w * 0.15]
            : [-viewport.w * 0.45, viewport.w * 0.45],
          modifier: mobile
            ? undefined
            : (x: number) => x + Math.sin(mainLoop.currentTime * 0.0005) * viewport.w * 0.5,
          duration: mobile ? 2400 : 5000,
          ease: mobile ? "inOutSine" : "inOutExpo",
          alternate: true,
          loop: true,
          onBegin: pulse,
          onLoop: pulse,
        } as Parameters<typeof animate>[1], 0);

      if (!mobile) {
        autoMove.add(cursor, {
          y: [-viewport.h * 0.45, viewport.h * 0.45],
          modifier: (y: number) => y + Math.cos(mainLoop.currentTime * 0.00009) * viewport.h * 0.5,
          duration: 2000,
          ease: "inOutQuad",
          alternate: true,
          loop: true,
        } as Parameters<typeof animate>[1], 0);
      }

      // Inicia o autoMove só depois da intro terminar
      introMove.then(() => autoMove.play());

      const manualMovementTimeout = createTimer({
        duration: 1500,
        onComplete: () => autoMove.play(),
      });

      const followPointer = (e: MouseEvent | TouchEvent) => {
        const event = e.type === "touchmove" ? (e as TouchEvent).touches[0]! : (e as MouseEvent);
        if (container) {
          const r = container.getBoundingClientRect();
          cursor.x = event.clientX - r.left - viewport.w;
          cursor.y = event.clientY - r.top - viewport.h;
        } else {
          cursor.x = event.clientX - viewport.w;
          cursor.y = event.clientY - viewport.h;
        }
        autoMove.pause();
        manualMovementTimeout.restart();
      };

      const target = container || document;
      target.addEventListener("mousemove", followPointer as EventListener);
      target.addEventListener("touchmove", followPointer as EventListener);

      cleanupFn = () => {
        target.removeEventListener("mousemove", followPointer as EventListener);
        target.removeEventListener("touchmove", followPointer as EventListener);
        mainLoop.pause();
        introMove.pause();
        autoMove.pause();
        manualMovementTimeout.pause();
      };
    };

    init();

    return () => {
      destroyed = true;
      cleanupFn?.();
    };
  }, []);

  return (
    <div className="creature-wrapper">
      <div ref={creatureRef} className="creature">
        {Array.from({ length: PARTICLE_COUNT }, (_, i) => (
          <div key={i} />
        ))}
      </div>
    </div>
  );
}
