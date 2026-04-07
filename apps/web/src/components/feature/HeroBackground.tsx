"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ---------- shaders para o background Perlin noise ---------- */
const BG_VS = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const BG_FS = `
  varying vec2 vUv;
  uniform float delta;
  uniform float detail;
  uniform vec2 resolution;

  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
  vec3 fade(vec3 t) {return t*t*t*(t*(t*6.0-15.0)+10.0);}

  float cnoise(vec3 P){
    vec3 Pi0 = floor(P);
    vec3 Pi1 = Pi0 + vec3(1.0);
    Pi0 = mod(Pi0, 289.0);
    Pi1 = mod(Pi1, 289.0);
    vec3 Pf0 = fract(P);
    vec3 Pf1 = Pf0 - vec3(1.0);
    vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
    vec4 iy = vec4(Pi0.yy, Pi1.yy);
    vec4 iz0 = Pi0.zzzz;
    vec4 iz1 = Pi1.zzzz;

    vec4 ixy = permute(permute(ix) + iy);
    vec4 ixy0 = permute(ixy + iz0);
    vec4 ixy1 = permute(ixy + iz1);

    vec4 gx0 = ixy0 / 7.0;
    vec4 gy0 = fract(floor(gx0) / 7.0) - 0.5;
    gx0 = fract(gx0);
    vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
    vec4 sz0 = step(gz0, vec4(0.0));
    gx0 -= sz0 * (step(0.0, gx0) - 0.5);
    gy0 -= sz0 * (step(0.0, gy0) - 0.5);

    vec4 gx1 = ixy1 / 7.0;
    vec4 gy1 = fract(floor(gx1) / 7.0) - 0.5;
    gx1 = fract(gx1);
    vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
    vec4 sz1 = step(gz1, vec4(0.0));
    gx1 -= sz1 * (step(0.0, gx1) - 0.5);
    gy1 -= sz1 * (step(0.0, gy1) - 0.5);

    vec3 g000 = vec3(gx0.x,gy0.x,gz0.x);
    vec3 g100 = vec3(gx0.y,gy0.y,gz0.y);
    vec3 g010 = vec3(gx0.z,gy0.z,gz0.z);
    vec3 g110 = vec3(gx0.w,gy0.w,gz0.w);
    vec3 g001 = vec3(gx1.x,gy1.x,gz1.x);
    vec3 g101 = vec3(gx1.y,gy1.y,gz1.y);
    vec3 g011 = vec3(gx1.z,gy1.z,gz1.z);
    vec3 g111 = vec3(gx1.w,gy1.w,gz1.w);

    vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
    g000 *= norm0.x;
    g010 *= norm0.y;
    g100 *= norm0.z;
    g110 *= norm0.w;
    vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
    g001 *= norm1.x;
    g011 *= norm1.y;
    g101 *= norm1.z;
    g111 *= norm1.w;

    float n000 = dot(g000, Pf0);
    float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
    float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
    float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
    float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
    float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
    float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
    float n111 = dot(g111, Pf1);

    vec3 fade_xyz = fade(Pf0);
    vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
    vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
    float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x);
    return 2.2 * n_xyz;
  }

  vec4 color1 = vec4(200.0, 219.0, 219.0, 255.0) / 255.0; // Cinza (#C8DBDB)
  vec4 color2 = vec4(145.0, 189.0, 219.0, 255.0) / 255.0; // Azul (#91BDDB)
  vec4 color3 = vec4(250.0, 248.0, 244.0, 255.0) / 255.0; // Branco quente (#FAF8F4)

  // Cores vibrantes para faixas reveladas
  vec4 vColor1 = vec4(1.0, 90.0, 170.0, 255.0) / 255.0;   // #015aaa
  vec4 vColor2 = vec4(125.0, 124.0, 120.0, 255.0) / 255.0; // #7d7c78

  uniform sampler2D u_mask;

  void main() {
    float timeDelta = delta * 0.0001;
    float noise = abs(cnoise(vec3(vUv*2.0, timeDelta+(detail * 0.5))));

    float reveal = texture2D(u_mask, vUv).r;

    // === Modo normal: linhas finas ===
    vec4 normalColor = color3;
    float thickness = 0.0015;
    float blur = 0.003;
    float line1 = smoothstep(thickness + blur, thickness, abs(noise - 0.4));
    float line2 = smoothstep(thickness + blur, thickness, abs(noise - 0.25));
    normalColor = mix(normalColor, color2, line2);
    normalColor = mix(normalColor, color1, line1);

    // === Modo revelado: faixas grossas com centro oco ===
    vec4 revealedColor = color3;
    float outerW = 0.045;
    float innerW = 0.005;
    float blurR = 0.006;

    // Faixa 1: banda ao redor de noise = 0.4, centro oco
    float outer1 = smoothstep(outerW + blurR, outerW, abs(noise - 0.4));
    float inner1 = smoothstep(innerW + blurR, innerW, abs(noise - 0.4));
    float band1 = outer1 * (1.0 - inner1);

    // Faixa 2: banda ao redor de noise = 0.25, centro oco
    float outer2 = smoothstep(outerW + blurR, outerW, abs(noise - 0.25));
    float inner2 = smoothstep(innerW + blurR, innerW, abs(noise - 0.25));
    float band2 = outer2 * (1.0 - inner2);

    revealedColor = mix(revealedColor, vColor2, band2 * 0.65);
    revealedColor = mix(revealedColor, vColor1, band1 * 0.65);

    gl_FragColor = mix(normalColor, revealedColor, reveal);
  }
`;

/* ---------- shaders para o capacete ---------- */
const HELMET_VS = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const HELMET_FS = `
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

    float reveal = texture2D(u_mask, vUv).r;

    if (reveal < 0.005) discard;

    vec4 helmet = texture2D(u_helmet, localUv);

    float edge = smoothstep(0.03, 0.05, reveal) - smoothstep(0.06, 0.08, reveal);
    vec3 color = mix(helmet.rgb, vec3(1.0), edge * 0.3);

    gl_FragColor = vec4(color, helmet.a * reveal);
  }
`;

/* ---------- constantes ---------- */
const REVEAL_RADIUS_BASE = 220;
const REF_W = 1440;

const HELMET_X_BASE = 360;
const HELMET_Y_BASE = 100;
const HELMET_SIZE_BASE = 740;

function computeHelmetPlacement(containerW: number) {
  const scale = containerW / REF_W;
  return {
    x: HELMET_X_BASE * scale,
    y: HELMET_Y_BASE * scale,
    size: HELMET_SIZE_BASE * scale,
  };
}

export function HeroBackground() {
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const helmetCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const helmetCanvas = helmetCanvasRef.current;
    if (!bgCanvas || !helmetCanvas) return;

    const container = bgCanvas.closest(".hero-cursor-reveal") as HTMLElement | null;
    if (container) container.style.cursor = "none";

    const getSize = () => {
      const r = container?.getBoundingClientRect();
      return {
        w: r ? Math.round(r.width) : window.innerWidth,
        h: r ? Math.round(r.height) : window.innerHeight,
      };
    };

    const { w: initW, h: initH } = getSize();

    /* ======== Máscara compartilhada (background + capacete) ======== */
    const helmetMaskCanvas = document.createElement("canvas");
    helmetMaskCanvas.width = initW;
    helmetMaskCanvas.height = initH;
    const helmetMaskCtx = helmetMaskCanvas.getContext("2d")!;
    helmetMaskCtx.fillStyle = "#000";
    helmetMaskCtx.fillRect(0, 0, initW, initH);

    const helmetMaskTexture = new THREE.CanvasTexture(helmetMaskCanvas);
    helmetMaskTexture.minFilter = THREE.LinearFilter;
    helmetMaskTexture.magFilter = THREE.LinearFilter;

    /* ======== RENDERER 1: Background Perlin noise (z-index 0) ======== */
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, antialias: true });
    bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    bgRenderer.setSize(initW, initH, false);

    const bgMaterial = new THREE.ShaderMaterial({
      vertexShader: BG_VS,
      fragmentShader: BG_FS,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        delta: { value: 1.0 },
        detail: { value: 0.5 },
        resolution: { value: new THREE.Vector2(initW, initH) },
        u_mask: { value: helmetMaskTexture },
      },
    });

    const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMaterial);
    bgScene.add(bgQuad);

    /* ======== RENDERER 2: Capacete (z-index 2) ======== */
    const hRenderer = new THREE.WebGLRenderer({ canvas: helmetCanvas, alpha: true, antialias: true });
    hRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    hRenderer.setSize(initW, initH, false);

    const hScene = new THREE.Scene();
    const hCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let helmetMaterial: THREE.ShaderMaterial | null = null;
    let helmetQuad: THREE.Mesh | null = null;
    let helmetImgAspect = 1;

    const loader = new THREE.TextureLoader();
    loader.load("/images/1.png", (helmetTexture) => {
      helmetTexture.minFilter = THREE.LinearFilter;
      helmetTexture.magFilter = THREE.LinearFilter;
      helmetTexture.colorSpace = THREE.SRGBColorSpace;

      const img = helmetTexture.image as HTMLImageElement;
      helmetImgAspect = img.naturalHeight / img.naturalWidth;
      const { w, h } = getSize();
      const hp = computeHelmetPlacement(w);

      helmetMaterial = new THREE.ShaderMaterial({
        vertexShader: HELMET_VS,
        fragmentShader: HELMET_FS,
        uniforms: {
          u_helmet: { value: helmetTexture },
          u_mask: { value: helmetMaskTexture },
          u_resolution: { value: new THREE.Vector2(w * hRenderer.getPixelRatio(), h * hRenderer.getPixelRatio()) },
          u_helmetTopLeft: { value: new THREE.Vector2(hp.x * hRenderer.getPixelRatio(), hp.y * hRenderer.getPixelRatio()) },
          u_helmetSize: { value: new THREE.Vector2(hp.size * hRenderer.getPixelRatio(), hp.size * helmetImgAspect * hRenderer.getPixelRatio()) },
        },
        transparent: true, depthWrite: false, depthTest: false,
      });

      helmetQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), helmetMaterial);
      hScene.add(helmetQuad);
    });

    /* ---- mouse tracking ---- */
    const smoothMouse = { x: -9999, y: -9999 };
    const targetMouse = { x: -9999, y: -9999 };
    let mouseInside = false;
    let autoMode = true;
    let helmetFullyRevealed = false;
    let autoRevealFrames = 0;
    const AUTO_REVEAL_THRESHOLD = 360; // ~6s at 60fps -> revela tudo
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const onPointerMove = (e: PointerEvent) => {
      const r = container?.getBoundingClientRect();
      targetMouse.x = r ? e.clientX - r.left : e.clientX;
      targetMouse.y = r ? e.clientY - r.top : e.clientY;
      mouseInside = true;
      autoMode = false;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { autoMode = true; }, 2000);
    };

    const onPointerLeave = () => {
      mouseInside = false;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { autoMode = true; }, 1000);
    };

    (container || window).addEventListener("pointermove", onPointerMove as EventListener);
    (container || bgCanvas).addEventListener("pointerleave", onPointerLeave as EventListener);

    // Touch support
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const r = container?.getBoundingClientRect();
        targetMouse.x = r ? e.touches[0]!.clientX - r.left : e.touches[0]!.clientX;
        targetMouse.y = r ? e.touches[0]!.clientY - r.top : e.touches[0]!.clientY;
        mouseInside = true;
      }
    };
    const onTouchEnd = () => { mouseInside = false; };

    (container || window).addEventListener("touchmove", onTouchMove as EventListener, { passive: true });
    (container || window).addEventListener("touchend", onTouchEnd as EventListener);

    /* ---- animation ---- */
    let animId = 0;

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);

      const { w: cw } = getSize();
      const hp = computeHelmetPlacement(cw);
      const hpH = hp.size * helmetImgAspect;

      // Auto-mode: lê posição do creature cursor
      if (autoMode) {
        const pos = (container as any)?.__creatureCursorPos;
        if (pos) {
          targetMouse.x = pos.x;
          targetMouse.y = pos.y;
          mouseInside = true;
        }
      }

      // Smooth mouse
      if (mouseInside) {
        if (smoothMouse.x < -1000) {
          smoothMouse.x = targetMouse.x;
          smoothMouse.y = targetMouse.y;
        } else {
          smoothMouse.x += (targetMouse.x - smoothMouse.x) * 0.12;
          smoothMouse.y += (targetMouse.y - smoothMouse.y) * 0.12;
        }
      }

      // Update background shader uniforms
      bgMaterial.uniforms.delta.value = time;

      // Render background
      bgRenderer.render(bgScene, bgCamera);

      // Após revelar totalmente, mantém a máscara branca sem mais lógica
      if (!helmetFullyRevealed) {
        // Acumula o trail tanto no auto-mode quanto no manual
        if (mouseInside && smoothMouse.x > -1000) {
          if (
            smoothMouse.x >= hp.x && smoothMouse.x <= hp.x + hp.size &&
            smoothMouse.y >= hp.y && smoothMouse.y <= hp.y + hpH
          ) {
            autoRevealFrames++;
            const maskRadius = REVEAL_RADIUS_BASE * (cw / REF_W);
            const grd = helmetMaskCtx.createRadialGradient(
              smoothMouse.x, smoothMouse.y, 0,
              smoothMouse.x, smoothMouse.y, maskRadius
            );
            grd.addColorStop(0, "rgba(255,255,255,1)");
            grd.addColorStop(0.6, "rgba(255,255,255,0.6)");
            grd.addColorStop(1, "rgba(255,255,255,0)");
            helmetMaskCtx.fillStyle = grd;
            helmetMaskCtx.fillRect(
              smoothMouse.x - maskRadius, smoothMouse.y - maskRadius,
              maskRadius * 2, maskRadius * 2
            );
          }

          // Após tempo suficiente, revela tudo de vez
          if (autoRevealFrames >= AUTO_REVEAL_THRESHOLD) {
            helmetMaskCtx.fillStyle = "#fff";
            helmetMaskCtx.fillRect(0, 0, helmetMaskCanvas.width, helmetMaskCanvas.height);
            helmetFullyRevealed = true;
          }
        }
        helmetMaskTexture.needsUpdate = true;
      }

      // Render capacete
      if (helmetQuad) {
        hRenderer.render(hScene, hCamera);
      }
    };

    /* ---- resize ---- */
    const resize = () => {
      const { w, h } = getSize();

      bgRenderer.setSize(w, h, false);
      bgMaterial.uniforms.resolution.value.set(w, h);

      hRenderer.setSize(w, h, false);
      helmetMaskCanvas.width = w;
      helmetMaskCanvas.height = h;
      helmetMaskCtx.fillStyle = "#000";
      helmetMaskCtx.fillRect(0, 0, w, h);
      helmetMaskTexture.needsUpdate = true;
      if (helmetMaterial) {
        const hDpr = hRenderer.getPixelRatio();
        const hp = computeHelmetPlacement(w);
        helmetMaterial.uniforms.u_resolution.value.set(w * hDpr, h * hDpr);
        helmetMaterial.uniforms.u_helmetTopLeft.value.set(hp.x * hDpr, hp.y * hDpr);
        helmetMaterial.uniforms.u_helmetSize.value.set(hp.size * hDpr, hp.size * helmetImgAspect * hDpr);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    animId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", resize);
      (container || window).removeEventListener("pointermove", onPointerMove as EventListener);
      (container || bgCanvas).removeEventListener("pointerleave", onPointerLeave as EventListener);
      (container || window).removeEventListener("touchmove", onTouchMove as EventListener);
      (container || window).removeEventListener("touchend", onTouchEnd as EventListener);
      cancelAnimationFrame(animId);
      if (idleTimer) clearTimeout(idleTimer);
      if (container) container.style.cursor = "";
      bgMaterial.dispose();
      bgQuad.geometry.dispose();
      helmetMaterial?.dispose();
      if (helmetQuad) helmetQuad.geometry.dispose();
      helmetMaskTexture.dispose();
      bgRenderer.dispose();
      hRenderer.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={bgCanvasRef} className="hero-bg-canvas" aria-hidden />
      <canvas ref={helmetCanvasRef} className="hero-helmet-canvas" aria-hidden />
    </>
  );
}
