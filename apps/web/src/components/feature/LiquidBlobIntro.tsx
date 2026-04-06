"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BlobTrail, type GlobalUniforms } from "@/hooks/useLiquidTrail";

export function LiquidBlobIntro() {
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorFollowerRef = useRef<HTMLDivElement>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [cursorActive, setCursorActive] = useState(false);
  const [cursorHover, setCursorHover] = useState(false);

  useEffect(() => {
    const shell = shellRef.current;
    const header = document.querySelector<HTMLElement>(".site-header");

    if (!shell || !header) return;

    const syncHeaderOffset = () => {
      shell.style.setProperty(
        "--intro-header-offset",
        `${Math.round(header.getBoundingClientRect().height)}px`
      );
    };

    syncHeaderOffset();

    const observer =
      "ResizeObserver" in window
        ? new ResizeObserver(() => {
          syncHeaderOffset();
        })
        : null;

    observer?.observe(header);
    window.addEventListener("resize", syncHeaderOffset);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncHeaderOffset);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const shell = shellRef.current;

    if (!canvas || !shell) return;

    let isMounted = true;
    let cursorFrame = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let blob: BlobTrail | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let quad: THREE.Mesh | null = null;
    let helmetTexture: THREE.Texture | null = null;
    let halftoneTexture: THREE.Texture | null = null;
    let portraitTexture: THREE.Texture | null = null;

    const mouse = new THREE.Vector2();
    const currentMouse = new THREE.Vector2();
    const clock = new THREE.Clock();
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const globalUniforms: GlobalUniforms = {
      time: { value: 0 },
      dTime: { value: 0 },
      aspect: { value: window.innerWidth / window.innerHeight }
    };

    const cursor = {
      mouseX: window.innerWidth / 2,
      mouseY: window.innerHeight / 2,
      dotX: window.innerWidth / 2,
      dotY: window.innerHeight / 2,
      followerX: window.innerWidth / 2,
      followerY: window.innerHeight / 2
    };

    const animateCursor = () => {
      const dot = cursorDotRef.current;
      const follower = cursorFollowerRef.current;

      cursor.dotX += (cursor.mouseX - cursor.dotX) * 0.8;
      cursor.dotY += (cursor.mouseY - cursor.dotY) * 0.8;
      cursor.followerX += (cursor.mouseX - cursor.followerX) * 0.15;
      cursor.followerY += (cursor.mouseY - cursor.followerY) * 0.15;

      if (dot) {
        dot.style.setProperty("--tx", `${cursor.dotX}px`);
        dot.style.setProperty("--ty", `${cursor.dotY}px`);
      }

      if (follower) {
        follower.style.setProperty("--tx", `${cursor.followerX}px`);
        follower.style.setProperty("--ty", `${cursor.followerY}px`);
      }

      cursorFrame = window.requestAnimationFrame(animateCursor);
    };

    const handlePointerMove = (event: PointerEvent) => {
      cursor.mouseX = event.clientX;
      cursor.mouseY = event.clientY;

      mouse.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1
      );

      blob?.setPointer(mouse.x, mouse.y);
    };

    const handlePointerEnter = () => {
      setCursorActive(true);
    };

    const handlePointerLeave = () => {
      setCursorActive(false);
      setCursorHover(false);
      mouse.set(0, 0);
      blob?.resetPointer();
    };

    const handleResize = () => {
      const bounds = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(bounds.width));
      const height = Math.max(1, Math.round(bounds.height));

      renderer?.setSize(width, height, false);
      renderer?.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      blob?.setSize(width, height);
      globalUniforms.aspect.value = width / height;
      material?.uniforms.resolution.value.set(width, height);
    };

    const init = async () => {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: "high-performance"
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        blob = new BlobTrail(renderer, globalUniforms);

        const textureLoader = new THREE.TextureLoader();
        [helmetTexture, halftoneTexture, portraitTexture] = await Promise.all([
          textureLoader.loadAsync("/images/1.png"),
          textureLoader.loadAsync("/images/2.png"),
          textureLoader.loadAsync("/images/3.png")
        ]);

        if (!isMounted || !renderer || !blob) return;

        [helmetTexture, halftoneTexture, portraitTexture].forEach((texture) => {
          texture.minFilter = THREE.LinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.colorSpace = THREE.SRGBColorSpace;
        });

        const portraitImage = portraitTexture.image as { width: number; height: number };
        const helmetImage = helmetTexture.image as { width: number; height: number };

        const helmetHeight = window.innerHeight * 0.62;
        const helmetWidth = helmetHeight * (helmetImage.width / helmetImage.height);

        // Pixel-based placement from the top-left of the intro canvas.
        const helmetPlacement = {
          topLeft: new THREE.Vector2((window.innerWidth - helmetWidth) * 0.5 + 10, 8),
          size: new THREE.Vector2(helmetWidth, helmetHeight)
        };

        material = new THREE.ShaderMaterial({
          uniforms: {
            time: globalUniforms.time,
            mousePos: { value: new THREE.Vector2(0, 0) },
            resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
            texMan: { value: portraitTexture },
            texHalftone: { value: halftoneTexture },
            texHelmet: { value: helmetTexture },
            texBlob: { value: blob.rtOutput.texture },
            manRes: {
              value: new THREE.Vector2(portraitImage.width, portraitImage.height)
            },
            manScale: { value: 0.84 },
            manOffset: { value: new THREE.Vector2(0.0, -0.10) },
            helmetTopLeft: { value: helmetPlacement.topLeft },
            helmetSize: { value: helmetPlacement.size }
          },
          vertexShader: `
            varying vec2 vUv;

            void main() {
              vUv = uv;
              gl_Position = vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform sampler2D texMan;
            uniform sampler2D texHalftone;
            uniform sampler2D texHelmet;
            uniform sampler2D texBlob;

            uniform vec2 resolution;
            uniform vec2 manRes;
            uniform float manScale;
            uniform vec2 manOffset;
            uniform float time;
            uniform vec2 mousePos;
            uniform vec2 helmetTopLeft;
            uniform vec2 helmetSize;

            varying vec2 vUv;

            vec2 getCoverUv(vec2 uv, vec2 res, vec2 texRes) {
              vec2 ratio = res / texRes;
              float coverRatio = max(ratio.x, ratio.y);
              vec2 newRes = texRes * coverRatio;
              vec2 offset = (newRes - res) / 2.0 / newRes;
              vec2 scale = res / newRes;
              return uv * scale + offset;
            }

            vec2 getPlacedUv(vec2 uv, vec2 res, vec2 topLeftPx, vec2 sizePx) {
              vec2 fragPx = vec2(uv.x * res.x, (1.0 - uv.y) * res.y);
              vec2 localUv = (fragPx - topLeftPx) / sizePx;
              return vec2(localUv.x, 1.0 - localUv.y);
            }

            void main() {
              vec2 parallax = mousePos * 0.01;

              vec2 manBaseUv = (vUv - vec2(0.5)) / manScale + vec2(0.5);
              vec2 uvMan = getCoverUv(manBaseUv + parallax - manOffset, resolution, manRes);
              vec4 cMan = texture2D(texMan, uvMan);

              vec2 uvHelmet = getPlacedUv(vUv, resolution, helmetTopLeft, helmetSize);
              vec2 uvHalftone = uvHelmet;

              vec4 cHalftone = vec4(0.0);
              vec4 cHelmet = vec4(0.0);

              bool halftoneInBounds =
                uvHalftone.x >= 0.0 && uvHalftone.x <= 1.0 &&
                uvHalftone.y >= 0.0 && uvHalftone.y <= 1.0;
              bool helmetInBounds =
                uvHelmet.x >= 0.0 && uvHelmet.x <= 1.0 &&
                uvHelmet.y >= 0.0 && uvHelmet.y <= 1.0;

              if (halftoneInBounds) {
                cHalftone = texture2D(texHalftone, uvHalftone);
              }

              if (helmetInBounds) {
                cHelmet = texture2D(texHelmet, uvHelmet);
              }

              float mask = texture2D(texBlob, vUv).r;
              vec3 finalColor = cMan.rgb;

              if (halftoneInBounds || helmetInBounds) {
                float halfAlpha = smoothstep(0.05, 0.2, length(cHalftone.rgb));
                float helmetAlpha = smoothstep(0.05, 0.2, length(cHelmet.rgb));

                float y = fract(uvHalftone.y * 3.0 - time * 0.6);
                float scanline = smoothstep(0.0, 0.05, y) - smoothstep(0.1, 0.3, y);

                finalColor = mix(finalColor, cHalftone.rgb, halfAlpha * (scanline * 0.8 + 0.2));
                finalColor = mix(finalColor, cHelmet.rgb, mask * helmetAlpha);
              }

              gl_FragColor = vec4(finalColor, 1.0);
            }
          `
        });

        quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
        scene.add(quad);

        renderer.setAnimationLoop(() => {
          const delta = clock.getDelta();
          globalUniforms.time.value += delta;
          globalUniforms.dTime.value = delta;

          currentMouse.lerp(mouse, 0.1);
          material?.uniforms.mousePos.value.copy(currentMouse);

          blob?.render();
          renderer?.render(scene, camera);
        });

        setIsLoaded(true);
        handleResize();
      } catch (error) {
        console.error("Failed to initialize liquid blob intro", error);

        if (isMounted) {
          setHasError(true);
          setIsLoaded(true);
        }
      }
    };

    animateCursor();
    shell.addEventListener("pointermove", handlePointerMove);
    shell.addEventListener("pointerenter", handlePointerEnter);
    shell.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("resize", handleResize);

    void init();

    return () => {
      isMounted = false;
      window.cancelAnimationFrame(cursorFrame);
      window.removeEventListener("resize", handleResize);
      shell.removeEventListener("pointermove", handlePointerMove);
      shell.removeEventListener("pointerenter", handlePointerEnter);
      shell.removeEventListener("pointerleave", handlePointerLeave);

      renderer?.setAnimationLoop(null);
      blob?.dispose();
      material?.dispose();

      if (quad) {
        quad.geometry.dispose();
        scene.remove(quad);
      }

      helmetTexture?.dispose();
      halftoneTexture?.dispose();
      portraitTexture?.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <section
      className={[
        "intro-shell",
        cursorActive ? "cursor-active" : "",
        cursorHover ? "cursor-hover" : "",
        hasError ? "has-error" : ""
      ]
        .filter(Boolean)
        .join(" ")}
      id="top"
      ref={shellRef}
    >
      <canvas ref={canvasRef} className="intro-canvas" />

      <a className="intro-brand" href="#top" aria-label="Lucas Foresti">
        <img className="intro-brand-image" src="/images/logo.svg" alt="Lucas Foresti" />
      </a>

      <div className={isLoaded && !hasError ? "intro-loader is-hidden" : "intro-loader"}>
        <div className="intro-spinner" />
        <p>{hasError ? "Nao foi possivel iniciar a abertura." : "Carregando abertura..."}</p>
      </div>

      <div aria-hidden className="intro-cursor-dot" ref={cursorDotRef} />
      <div aria-hidden className="intro-cursor-follower" ref={cursorFollowerRef} />

      <div className="intro-overlay" />
    </section>
  );
}
