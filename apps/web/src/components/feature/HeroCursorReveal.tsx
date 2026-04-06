"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import { HeroBackground } from "./HeroBackground";

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT = `
  uniform sampler2D u_helmet;
  uniform sampler2D u_mask;
  uniform vec2 u_resolution;
  uniform vec2 u_helmetTopLeft;
  uniform vec2 u_helmetSize;

  varying vec2 vUv;

  void main() {
    vec2 fragPx = vec2(vUv.x * u_resolution.x, (1.0 - vUv.y) * u_resolution.y);
    vec2 localUv = (fragPx - u_helmetTopLeft) / u_helmetSize;
    localUv.y = 1.0 - localUv.y;

    if (localUv.x < 0.0 || localUv.x > 1.0 || localUv.y < 0.0 || localUv.y > 1.0) {
      discard;
    }

    float mask = texture2D(u_mask, vUv).r;

    if (mask < 0.005) {
      discard;
    }

    // Borda nitida com contorno branco fino
    float inner = smoothstep(0.04, 0.06, mask);
    float edge = smoothstep(0.03, 0.05, mask) - smoothstep(0.06, 0.08, mask);

    vec4 helmet = texture2D(u_helmet, localUv);
    vec3 color = mix(vec3(1.0), helmet.rgb, inner);
    float alpha = max(inner, edge) * helmet.a;

    gl_FragColor = vec4(color, alpha);
  }
`;

// Desenha blob liquido organico
function drawLiquidBlob(
  ctx: CanvasRenderingContext2D,
  radius: number,
  time: number
) {
  const seg = 120;
  ctx.beginPath();
  for (let i = 0; i <= seg; i++) {
    const t = ((i % seg) / seg) * Math.PI * 2;
    const w1 = Math.sin(t * 3 + time * 2.5);
    const w2 = Math.cos(t * 5 - time * 1.5);
    const w3 = Math.sin(t * 7 + time * 3);
    const noise = (w1 * 0.5 + w2 * 0.3 + w3 * 0.2) * (radius * 0.15);
    const r = radius + noise;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function HeroCursorReveal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blobCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // useEffect(() => {
  //   const canvas = canvasRef.current;
  //   const blobCanvas = blobCanvasRef.current;
  //   const container = containerRef.current;
  //   if (!canvas || !blobCanvas || !container) return;
  //
  //   if (window.matchMedia("(pointer: coarse)").matches) return;
  //
  //   let isMounted = true;
  //
  //   const renderer = new THREE.WebGLRenderer({
  //     canvas,
  //     antialias: false,
  //     alpha: true,
  //     powerPreference: "high-performance",
  //   });
  //   renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  //   renderer.setClearColor(0x000000, 0);
  //
  //   const scene = new THREE.Scene();
  //   const camera = new THREE.Camera();
  //
  //   const maskCanvas = document.createElement("canvas");
  //   const maskCtx = maskCanvas.getContext("2d")!;
  //   const blobCtx = blobCanvas.getContext("2d")!;
  //
  //   const cursorTarget = { x: 0, y: 0 };
  //   const cursorSmooth = { x: 0, y: 0 };
  //   const blobMouse = { x: -300, y: -300 };
  //   const blobPos = { x: -300, y: -300 };
  //   let blobTime = 0;
  //   let isInside = false;
  //   let currentStretch = 0;
  //   let currentAngle = 0;
  //   let autoMode = true;
  //   let autoTime = 0;
  //   let idleTimer: ReturnType<typeof setTimeout> | null = null;
  //
  //   let material: THREE.ShaderMaterial | null = null;
  //   let quad: THREE.Mesh | null = null;
  //   let maskTexture: THREE.CanvasTexture | null = null;
  //
  //   const HELMET_X = 360;
  //   const HELMET_Y = 130;
  //   const HELMET_SIZE = 780;
  //   const BLOB_RADIUS = 80;
  //
  //   const computeHelmetPlacement = (
  //     _cW: number, _cH: number, imgW: number, imgH: number
  //   ) => ({
  //     left: HELMET_X, top: HELMET_Y,
  //     w: HELMET_SIZE, h: HELMET_SIZE * (imgH / imgW),
  //   });
  //
  //   let helmetImgW = 0;
  //   let helmetImgH = 0;
  //
  //   const handleResize = () => {
  //     const rect = container.getBoundingClientRect();
  //     const w = Math.round(rect.width);
  //     const h = Math.round(rect.height);
  //     renderer.setSize(w, h, false);
  //     maskCanvas.width = w;
  //     maskCanvas.height = h;
  //     blobCanvas.width = w;
  //     blobCanvas.height = h;
  //     if (material && helmetImgW > 0) {
  //       material.uniforms.u_resolution.value.set(w, h);
  //       const p = computeHelmetPlacement(w, h, helmetImgW, helmetImgH);
  //       material.uniforms.u_helmetTopLeft.value.set(p.left, p.top);
  //       material.uniforms.u_helmetSize.value.set(p.w, p.h);
  //     }
  //   };
  //
  //   const handlePointerMove = (event: PointerEvent) => {
  //     const rect = container.getBoundingClientRect();
  //     const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  //     const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  //     cursorTarget.x = nx;
  //     cursorTarget.y = ny;
  //     blobMouse.x = event.clientX - rect.left;
  //     blobMouse.y = event.clientY - rect.top;
  //     isInside = true;
  //     autoMode = false;
  //     if (idleTimer) clearTimeout(idleTimer);
  //     idleTimer = setTimeout(() => { autoMode = true; }, 2000);
  //   };
  //
  //   const handlePointerLeave = () => {
  //     cursorTarget.x = 0;
  //     cursorTarget.y = 0;
  //     isInside = false;
  //     blobMouse.x = -300;
  //     blobMouse.y = -300;
  //     if (idleTimer) clearTimeout(idleTimer);
  //     idleTimer = setTimeout(() => { autoMode = true; }, 1000);
  //   };
  //
  //   const renderBlob = (
  //     ctx: CanvasRenderingContext2D,
  //     w: number, h: number,
  //     fill: string,
  //     stroke?: string
  //   ) => {
  //     ctx.clearRect(0, 0, w, h);
  //     if (!isInside && blobPos.x < -100) return;
  //     const bdx = blobMouse.x - blobPos.x;
  //     const bdy = blobMouse.y - blobPos.y;
  //     const dist = Math.sqrt(bdx * bdx + bdy * bdy);
  //     const targetStretch = Math.min(dist * 0.003, 0.12);
  //     const targetAngle = dist > 0.1 ? Math.atan2(bdy, bdx) : currentAngle;
  //     currentStretch += (targetStretch - currentStretch) * 0.06;
  //     let angleDiff = targetAngle - currentAngle;
  //     while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  //     while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  //     currentAngle += angleDiff * 0.08;
  //     ctx.save();
  //     ctx.translate(blobPos.x, blobPos.y);
  //     ctx.rotate(currentAngle);
  //     ctx.scale(1 + currentStretch, 1 - currentStretch);
  //     drawLiquidBlob(ctx, BLOB_RADIUS, blobTime);
  //     ctx.fillStyle = fill;
  //     ctx.fill();
  //     if (stroke) {
  //       ctx.strokeStyle = stroke;
  //       ctx.lineWidth = 1;
  //       ctx.stroke();
  //     }
  //     ctx.restore();
  //   };
  //
  //   const init = async () => {
  //     try {
  //       const loader = new THREE.TextureLoader();
  //       const helmetTexture = await loader.loadAsync("/images/1.png");
  //       if (!isMounted) { helmetTexture.dispose(); return; }
  //       helmetTexture.minFilter = THREE.LinearFilter;
  //       helmetTexture.magFilter = THREE.LinearFilter;
  //       helmetTexture.colorSpace = THREE.SRGBColorSpace;
  //       const helmetImage = helmetTexture.image as HTMLImageElement;
  //       helmetImgW = helmetImage.naturalWidth;
  //       helmetImgH = helmetImage.naturalHeight;
  //       const rect = container.getBoundingClientRect();
  //       const p = computeHelmetPlacement(rect.width, rect.height, helmetImgW, helmetImgH);
  //       maskTexture = new THREE.CanvasTexture(maskCanvas);
  //       maskTexture.minFilter = THREE.LinearFilter;
  //       maskTexture.magFilter = THREE.LinearFilter;
  //       material = new THREE.ShaderMaterial({
  //         vertexShader: VERTEX,
  //         fragmentShader: FRAGMENT,
  //         uniforms: {
  //           u_helmet: { value: helmetTexture },
  //           u_mask: { value: maskTexture },
  //           u_resolution: { value: new THREE.Vector2(rect.width, rect.height) },
  //           u_helmetTopLeft: { value: new THREE.Vector2(p.left, p.top) },
  //           u_helmetSize: { value: new THREE.Vector2(p.w, p.h) },
  //         },
  //         transparent: true,
  //         depthWrite: false,
  //         depthTest: false,
  //       });
  //       quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  //       scene.add(quad);
  //       handleResize();
  //       renderer.setAnimationLoop(() => {
  //         blobTime += 0.03;
  //         autoTime += 0.008;
  //         if (autoMode) {
  //           const cx = HELMET_X + HELMET_SIZE * 0.5;
  //           const cy = HELMET_Y + HELMET_SIZE * 0.45;
  //           const rx = HELMET_SIZE * 0.28;
  //           const ry = HELMET_SIZE * 0.22;
  //           blobMouse.x = cx + Math.sin(autoTime) * rx;
  //           blobMouse.y = cy + Math.sin(autoTime * 2) * ry;
  //           isInside = true;
  //         }
  //         blobPos.x += (blobMouse.x - blobPos.x) * 0.12;
  //         blobPos.y += (blobMouse.y - blobPos.y) * 0.12;
  //         cursorSmooth.x += (cursorTarget.x - cursorSmooth.x) * 0.05;
  //         cursorSmooth.y += (cursorTarget.y - cursorSmooth.y) * 0.05;
  //         if (bgRef.current) {
  //           const px = cursorSmooth.x * -20;
  //           const py = cursorSmooth.y * 15;
  //           bgRef.current.style.transform = `translate(${px.toFixed(2)}px, calc(18vh + ${py.toFixed(2)}px))`;
  //         }
  //         maskCtx.fillStyle = "#000";
  //         maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
  //         renderBlob(maskCtx, maskCanvas.width, maskCanvas.height, "#fff");
  //         maskTexture!.needsUpdate = true;
  //         renderBlob(blobCtx, blobCanvas.width, blobCanvas.height,
  //           "rgba(255, 255, 255, 0.04)", "rgba(255, 255, 255, 0.15)");
  //         renderer.render(scene, camera);
  //       });
  //     } catch (err) {
  //       console.error("HeroCursorReveal: failed to init WebGL", err);
  //     }
  //   };
  //
  //   container.addEventListener("pointermove", handlePointerMove);
  //   container.addEventListener("pointerleave", handlePointerLeave);
  //   window.addEventListener("resize", handleResize);
  //   void init();
  //
  //   return () => {
  //     isMounted = false;
  //     container.removeEventListener("pointermove", handlePointerMove);
  //     container.removeEventListener("pointerleave", handlePointerLeave);
  //     window.removeEventListener("resize", handleResize);
  //     renderer.setAnimationLoop(null);
  //     if (idleTimer) clearTimeout(idleTimer);
  //     maskTexture?.dispose();
  //     material?.dispose();
  //     if (quad) {
  //       quad.geometry.dispose();
  //       scene.remove(quad);
  //     }
  //     renderer.dispose();
  //   };
  // }, []);

  return (
    <section
      className={`hero-cursor-reveal${isLoaded ? " is-loaded" : ""}`}
      id="top"
      ref={containerRef}
    >
      <HeroBackground />

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/logoNome.svg"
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
            sizes="(max-width: 768px) 84vw, 46vw"
            className="hero-bg-image"
            onLoad={() => setIsLoaded(true)}
          />
        </div>
      </div>

      {/* <canvas
        ref={canvasRef}
        className="hero-helmet-canvas"
        aria-hidden
      />

      <canvas
        ref={blobCanvasRef}
        className="liquid-blob-cursor"
        aria-hidden
      /> */}
    </section>
  );
}
