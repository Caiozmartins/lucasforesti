"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";
import { BG_VS, BG_FS } from "@/shaders/noiseBackground";
import { galleryImages, type GalleryImage } from "@/data/galleryImages";

gsap.registerPlugin(ScrollTrigger);

export function HorizontalGallery() {
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackWrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const col3Ref = useRef<HTMLDivElement>(null);
  const bgMaterialRef = useRef<THREE.ShaderMaterial | null>(null);

  // Three.js background — só renderiza quando visível
  useEffect(() => {
    const c = bgCanvasRef.current;
    if (!c) return;
    const p = c.parentElement!;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: false });
    renderer.setPixelRatio(1);
    renderer.setSize(p.offsetWidth, p.offsetHeight, false);
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = new THREE.ShaderMaterial({
      vertexShader: BG_VS, fragmentShader: BG_FS,
      depthWrite: false, depthTest: false,
      uniforms: {
        delta: { value: 1 },
        detail: { value: 0.5 },
        resolution: { value: new THREE.Vector2(p.offsetWidth, p.offsetHeight) },
        u_blueAmount: { value: 0 },
      },
    });
    bgMaterialRef.current = mat;
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    let id = 0;
    let visible = false;
    let lastRender = 0;
    const TARGET_FPS = 30;
    const FRAME_INTERVAL = 1000 / TARGET_FPS;

    const anim = (t: number) => {
      id = requestAnimationFrame(anim);
      if (!visible) return;
      if (t - lastRender < FRAME_INTERVAL) return;
      lastRender = t;
      mat.uniforms.delta.value = t;
      renderer.render(scene, cam);
    };

    const observer = new IntersectionObserver(
      ([entry]) => { visible = !!entry?.isIntersecting; },
      { threshold: 0 }
    );
    observer.observe(p);

    const onR = () => { renderer.setSize(p.offsetWidth, p.offsetHeight, false); mat.uniforms.resolution.value.set(p.offsetWidth, p.offsetHeight); };
    window.addEventListener("resize", onR);
    id = requestAnimationFrame(anim);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onR);
      cancelAnimationFrame(id);
      mat.dispose();
      renderer.dispose();
      bgMaterialRef.current = null;
    };
  }, []);

  // GSAP — useLayoutEffect garante que ctx.revert() roda sincronamente
  // antes do React remover os nós do DOM, desfazendo o pin-spacer a tempo.
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;

    const trackWrap = trackWrapRef.current;
    if (!trackWrap) return;

    const ctx = gsap.context(() => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      // Estado inicial: galeria entra de baixo-direita
      gsap.set(trackWrap, { y: vh * 0.6, x: vw * 0.3 });

      // FASE 1: Diagonal de baixo-direita → posição normal
      const prevSection = document.querySelector(".helmet-zoom-scroll") as HTMLElement;
      const triggerEl = prevSection || outer;
      gsap.to(trackWrap, {
        y: 0,
        x: 0,
        ease: "none",
        scrollTrigger: {
          trigger: triggerEl,
          start: prevSection ? "80% top" : "top 80%",
          end: prevSection ? "bottom top" : "top top",
          scrub: 1,
          // Conforme a galeria entra (diagonal slide-in), o background do
          // shader também passa do default (off-white) para o azul, em sync
          // com o progresso da Fase 1.
          onUpdate: (self) => {
            const mat = bgMaterialRef.current;
            if (mat) {
              mat.uniforms.u_blueAmount.value = self.progress;
            }
          },
        },
      });

      ScrollTrigger.create({
        trigger: outer,
        start: "top top",
        end: () => {
          const total = track.scrollWidth - window.innerWidth;
          return `+=${total}`;
        },
        pin: true,
        scrub: 1.2,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          const total = track.scrollWidth - window.innerWidth;
          const vwNow = window.innerWidth;

          // ── Background blue→default transition based on Col 3 position ──
          const col3 = col3Ref.current;
          const mat = bgMaterialRef.current;
          if (col3 && mat && total > 0) {
            const col3Center = col3.offsetLeft + col3.offsetWidth / 2;
            const targetHorizP = (col3Center - vwNow / 2) / total;
            const blueFadeStart = Math.max(0, targetHorizP - 0.04);
            const blueFadeEnd = Math.min(1, targetHorizP + 0.22);

            let blueAmount: number;
            if (p <= blueFadeStart) {
              blueAmount = 1;
            } else if (p >= blueFadeEnd) {
              blueAmount = 0;
            } else {
              const t = (p - blueFadeStart) / (blueFadeEnd - blueFadeStart);
              const eased = t * t * (3 - 2 * t); // smoothstep
              blueAmount = 1 - eased;
            }
            mat.uniforms.u_blueAmount.value = blueAmount;
          }

          gsap.set(track, { x: -total * p });
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="hg-outer" ref={outerRef}>
      <div className="hg-sticky" ref={stickyRef}>
        <canvas ref={bgCanvasRef} className="hg-bg-canvas" aria-hidden />
        <div className="hg-track-wrap" ref={trackWrapRef}>
          <div className="hg-track" ref={trackRef}>
            {/* Col 1 — stacked */}
            <div className="hg-col">
              <GalleryItem img={galleryImages[0]} />
              <GalleryItem img={galleryImages[1]} />
            </div>

            <div className="hg-spacer" aria-hidden />

            {/* Col 2 — single large */}
            <div className="hg-col hg-col--center">
              <GalleryItem img={galleryImages[2]} />
            </div>

            <div className="hg-spacer hg-spacer--half" aria-hidden />

            {/* Col 3 — stacked (trigger point para o background voltar do azul) */}
            <div className="hg-col" ref={col3Ref}>
              <GalleryItem img={galleryImages[3]} />
              <div style={{ marginLeft: "60px" }}>
                <GalleryItem img={galleryImages[4]} />
              </div>
            </div>

            <div className="hg-spacer" aria-hidden />

            {/* Col 4 — single large */}
            <div className="hg-col hg-col--center">
              <GalleryItem img={galleryImages[5]} />
            </div>

            <div className="hg-spacer hg-spacer--half" aria-hidden />

            {/* Col 5 — stacked */}
            <div className="hg-col">
              <GalleryItem img={galleryImages[6]} />
              <GalleryItem img={galleryImages[7]} />
            </div>

            {/* Spacer para garantir que a última foto não seja cortada */}
            <div style={{ flex: "0 0 auto", width: "10vw" }} aria-hidden />
          </div>
        </div>

      </div>
    </div>
  );
}

function GalleryItem({ img }: { img: GalleryImage }) {
  return (
    <div className="hg-item" style={{ width: img.width }}>
      {img.label ? <span className="hg-eyebrow"><span className="hg-eyebrow-text">{img.label}</span></span> : null}
      <div className="hg-img-outline" style={{ height: img.height }}>
        <div className="hg-img-w" style={{ height: "100%" }}>
          <Image
            src={img.src}
            alt={img.label || ""}
            fill
            sizes="540px"
            style={{ objectFit: "cover" }}
          />
        </div>
      </div>
    </div>
  );
}
