"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { CreatureCursor } from "./CreatureCursor";
import { HeroBackground } from "./HeroBackground";

export function HeroCursorReveal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <section
      className={`hero-cursor-reveal${isLoaded ? " is-loaded" : ""}`}
      id="top"
      ref={containerRef}
    >
      <HeroBackground />

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/logoNomeAntigo.png"
        alt="Lucas Foresti"
        className="hero-logo"
      />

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
            // sizes intentionally omitted: 3.svg is a vector asset, so the
            // optimizer's srcset selection (which used to compute a 84vw
            // bitmap variant on mobile) would yield a too-small intrinsic
            // size that ignored object-fit: cover and left the WebGL noise
            // canvas visible on the sides.
            unoptimized
            className="hero-bg-image"
            onLoad={() => setIsLoaded(true)}
          />
        </div>
      </div>

      <CreatureCursor />

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExMHNoMXd4bWtkMDBob2x3eTduOHl0eTdiM2NldzRobWNvaHhubTNncyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/TouZohbMPgU66Xilmx/giphy.gif"
        alt=""
        className="hero-giphy"
      />
    </section>
  );
}
