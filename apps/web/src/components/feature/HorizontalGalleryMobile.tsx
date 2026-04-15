"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * Mobile variant of HorizontalGallery.
 *
 * Desktop uses a GSAP-pinned horizontal scroll with a WebGL noise background.
 * On mobile we render the same 8 images stacked vertically with a fade-up
 * reveal as each one enters the viewport, then the manifest SVG at the end.
 *
 * No GSAP / no WebGL — IntersectionObserver is enough and avoids the iOS
 * URL-bar pin jitter that ScrollTrigger has on touch devices.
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
    label: "",
    width: 315,
    height: 400,
    align: "left",
  },
  {
    src: "/images/gallery/470142350_18476126710035916_9200543727688614795_n.jpg",
    label: "",
    width: 250,
    height: 333,
    align: "right",
  },
  {
    src: "/images/gallery/470128637_18476471794035916_4993616150316154792_n.jpg",
    label: "",
    width: 420,
    height: 470,
    align: "full",
  },
  {
    src: "/images/gallery/469554618_18475408255035916_2590787904063008636_n.jpg",
    label: "",
    width: 260,
    height: 340,
    align: "left",
  },
  {
    src: "/images/gallery/468666134_18474367396035916_5062402763892510602_n (1).jpg",
    label: "",
    width: 365,
    height: 415,
    align: "full",
  },
];

export function HorizontalGalleryMobile() {
  const rootRef = useRef<HTMLDivElement>(null);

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
              <span className="hg-mobile__label">{img.label}</span>
            ) : null}
            <div className="hg-mobile__img-wrap">
              <Image
                src={img.src}
                alt={img.label || `Foto ${i + 1}`}
                fill
                sizes="92vw"
              />
            </div>
          </article>
        );
      })}

      <div className="hg-mobile__statement hg-mobile__item">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/Group 12.svg"
          alt="Manifesto tipografico Lucas Foresti"
        />
      </div>
    </section>
  );
}
