"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import * as THREE from "three";
import { BG_VS, BG_FS } from "@/shaders/noiseBackground";

/**
 * Mobile variant of HorizontalGallery.
 *
 * Desktop uses a GSAP-pinned horizontal scroll with a WebGL noise background.
 * On mobile we render the same 8 images stacked vertically with a fade-up
 * reveal as each one enters the viewport.
 */
type GalleryImage = {
  src: string;
  label: string;
  width: number;
  height: number;
  align?: "left" | "right" | "full";
};

const images: GalleryImage[] = [
  {
    src: "/images/gallery/658853219_18577465366035916_925068077393923241_n.jpg",
    label: "INTERLAGOS, 2024",
    width: 350,
    height: 430,
    align: "full",
  },
  {
    src: "/images/gallery/649235552_18571722136035916_2066166251550327407_n.jpg",
    label: "GOIANIA, 2024",
    width: 220,
    height: 280,
    align: "right",
  },
  {
    src: "/images/gallery/650828858_18097405210978234_5510456177945736467_n.jpg",
    label: "BASTIDORES, 2024",
    width: 540,
    height: 450,
    align: "full",
  },
  {
    src: "/images/gallery/470151529_18476204680035916_3261519837495509613_n.jpg",
    label: "TITULO 4",
    width: 315,
    height: 400,
    align: "left",
  },
  {
    src: "/images/gallery/470142350_18476126710035916_9200543727688614795_n.jpg",
    label: "TITULO 5",
    width: 250,
    height: 333,
    align: "right",
  },
  {
    src: "/images/gallery/470128637_18476471794035916_4993616150316154792_n.jpg",
    label: "TITULO 6",
    width: 320,
    height: 358,
    align: "full",
  },
  {
    src: "/images/gallery/469554618_18475408255035916_2590787904063008636_n.jpg",
    label: "TITULO 7",
    width: 260,
    height: 340,
    align: "left",
  },
  {
    src: "/images/gallery/468666134_18474367396035916_5062402763892510602_n (1).jpg",
    label: "TITULO 8",
    width: 365,
    height: 415,
    align: "full",
  },
];

export function HorizontalGalleryMobile() {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const bgMaterialRef = useRef<THREE.ShaderMaterial | null>(null);

  // Three.js animated background
  useEffect(() => {
    const c = bgCanvasRef.current;
    const root = rootRef.current;
    if (!c || !root) return;

    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: false });
    renderer.setPixelRatio(1);
    renderer.setSize(root.offsetWidth, root.offsetHeight, false);

    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = new THREE.ShaderMaterial({
      vertexShader: BG_VS,
      fragmentShader: BG_FS,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        delta: { value: 1 },
        detail: { value: 0.5 },
        resolution: { value: new THREE.Vector2(root.offsetWidth, root.offsetHeight) },
        u_blueAmount: { value: 0 },
      },
    });
    bgMaterialRef.current = mat;
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

    let id = 0;
    let visible = false;
    let lastRender = 0;
    const TARGET_FPS = 24;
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
    observer.observe(root);

    // Blue transition based on scroll position within the section
    const onScroll = () => {
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight;
      const sectionHeight = root.offsetHeight;
      const scrolled = vh - rect.top;
      const progress = Math.max(0, Math.min(1, scrolled / sectionHeight));

      // black → blue (0–30%), blue (30–60%), blue → black (60–100%)
      let blueAmount: number;
      if (progress < 0.3) {
        blueAmount = progress / 0.3;
      } else if (progress < 0.6) {
        blueAmount = 1;
      } else {
        blueAmount = 1 - (progress - 0.6) / 0.4;
      }
      mat.uniforms.u_blueAmount.value = blueAmount;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const onResize = () => {
      renderer.setSize(root.offsetWidth, root.offsetHeight, false);
      mat.uniforms.resolution.value.set(root.offsetWidth, root.offsetHeight);
    };
    window.addEventListener("resize", onResize);

    id = requestAnimationFrame(anim);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(id);
      mat.dispose();
      renderer.dispose();
      bgMaterialRef.current = null;
    };
  }, []);

  // Fade-up reveal
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const items = Array.from(
      root.querySelectorAll<HTMLElement>(".hg-mobile__item")
    );

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 }
    );

    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className="hg-mobile" ref={rootRef} aria-label="Galeria">
      <canvas ref={bgCanvasRef} className="hg-mobile__bg-canvas" aria-hidden />
      {images.map((img, i) => {
        const alignClass =
          img.align === "left"
            ? "hg-mobile__item--offset-left"
            : img.align === "right"
              ? "hg-mobile__item--offset-right"
              : "";
        const ar = `${img.width} / ${img.height}`;
        return (
          <article
            key={img.src}
            className={`hg-mobile__item ${alignClass}`.trim()}
            style={{ ["--hg-mobile-ar" as string]: ar }}
          >
            {img.label ? (
              <span className="hg-mobile__label"><span className="hg-mobile__label-text">{img.label}</span></span>
            ) : null}
            <div className="hg-mobile__img-outline">
              <div className="hg-mobile__img-wrap">
                <Image
                  src={img.src}
                  alt={img.label || `Foto ${i + 1}`}
                  fill
                  sizes="92vw"
                />
              </div>
            </div>
          </article>
        );
      })}

    </section>
  );
}
