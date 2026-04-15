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
    // Corrige aspect ratio: sem isso, em portrait mobile o noise fica
    // esticado verticalmente. Multiplica vUv pelo ratio antes de samplear
    // para que o padrão de noise mantenha proporção 1:1 em qualquer tela.
    float aspect = resolution.x / resolution.y;
    vec2 aspectUv = vec2(vUv.x * aspect, vUv.y) * 2.0;
    float noise = abs(cnoise(vec3(aspectUv, timeDelta+(detail * 0.5))));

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
const REVEAL_RADIUS_BASE = 120;
const REF_W = 1440;

// Source image (3.svg) intrinsic aspect ratio
const SRC_IMG_AR = 1792.5 / 1344;

// Face position in source image (normalized 0–1)
const FACE_NX = 0.23684;
const FACE_NSIZE = 0.5409;

// CSS transform on .hero-bg-frame, per breakpoint:
//   desktop: translateY(10vh) scale(0.95)
//   mobile (≤1024px): translateY(18vh)  ← no scale, "Lando full-bleed"
// Keep these in sync with the .hero-bg-frame rules in globals.css.
// IMPORTANT: o criterio aqui DEVE ser o mesmo do CSS @media (max-width).
// Antes usavamos aspect-ratio (coverByHeight), o que causava divergencia
// entre 769-1024px (iPad) onde JS achava "mobile" mas CSS aplicava desktop.
const FRAME_SCALE = 0.95;
const FRAME_TRANSLATE_VH = 0.10;
const MOBILE_FRAME_SCALE = 1;
const MOBILE_FRAME_TRANSLATE_VH = 0.18;
const MOBILE_BREAKPOINT_PX = 1024;

function isMobileLayout() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`).matches;
}

function computeHelmetPlacement(containerW: number, containerH: number) {
  // object-fit: cover picks the larger scale.
  const contAR = containerW / containerH;
  const coverByHeight = contAR <= SRC_IMG_AR;
  const coverW = coverByHeight ? containerH * SRC_IMG_AR : containerW;

  // object-position is `center top` on both breakpoints. The face/visor box
  // is horizontally centered in the source image (FACE_NX is the LEFT edge:
  // 0.237 + FACE_NSIZE/2 ≈ 0.507), so center alignment already lands the
  // visor at the horizontal screen center.
  const coverOffsetX = (containerW - coverW) / 2;

  // Position in frame coordinates (before CSS transform).
  const frameX = coverOffsetX + FACE_NX * coverW;
  const frameSize = FACE_NSIZE * coverW;

  // Critério agora segue o CSS (matchMedia), nao aspect ratio.
  const useMobile = isMobileLayout();
  const scale = useMobile ? MOBILE_FRAME_SCALE : FRAME_SCALE;
  const translateVh = useMobile ? MOBILE_FRAME_TRANSLATE_VH : FRAME_TRANSLATE_VH;

  // Apply CSS transform: scale from center, then translateY.
  const cx = containerW / 2;
  const cy = containerH / 2;

  return {
    x: cx + (frameX - cx) * scale,
    y: cy - cy * scale + containerH * translateVh,
    size: frameSize * scale,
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

    // Detect mobile/tablet — used to cap pixelRatio, drive auto-reveal,
    // and pick the right cursor visibility. Single source of truth.
    const isMobileViewport = window.matchMedia("(max-width: 1024px)").matches;
    if (container) container.style.cursor = isMobileViewport ? "auto" : "none";

    // Cap mais agressivo no mobile: iPhones tem DPR=3, renderizar Perlin
    // noise em ~4x pixels mata a GPU. 1.5 mantem nitidez sem derrubar FPS.
    const PIXEL_RATIO_CAP = isMobileViewport ? 1.5 : 2;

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
    bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIO_CAP));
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
    hRenderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIO_CAP));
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
      const hp = computeHelmetPlacement(w, h);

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

      // Auto-reveal mobile: simula um cursor varrendo a area do visor em
      // espiral. Sem isso, no celular o capacete fica eternamente mascarado
      // porque nao tem cursor nem CreatureCursor (display:none no mobile).
      if (isMobileViewport) {
        const startT = performance.now();
        const SWEEP_DURATION = 1600;
        const sweep = () => {
          if (helmetFullyRevealed) return;
          const now = performance.now();
          const t = Math.min(1, (now - startT) / SWEEP_DURATION);
          const { w: cw, h: ch } = getSize();
          const hp2 = computeHelmetPlacement(cw, ch);
          const hpH2 = hp2.size * helmetImgAspect;
          // Espiral: comeca grande, fecha no centro do visor
          const cx = hp2.x + hp2.size / 2;
          const cy = hp2.y + hpH2 * 0.4;
          const angle = t * Math.PI * 4;
          const radius = (1 - t) * hp2.size * 0.45;
          targetMouse.x = cx + Math.cos(angle) * radius;
          targetMouse.y = cy + Math.sin(angle) * radius;
          smoothMouse.x = targetMouse.x;
          smoothMouse.y = targetMouse.y;
          mouseInside = true;
          autoMode = true;
          if (t < 1) requestAnimationFrame(sweep);
        };
        requestAnimationFrame(sweep);
      }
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

    /* ---- visibility (pausa render quando fora do viewport) ---- */
    let visibleInViewport = true;
    const visObserver = container
      ? new IntersectionObserver(
          ([entry]) => { visibleInViewport = !!entry?.isIntersecting; },
          { threshold: 0 }
        )
      : null;
    if (container && visObserver) visObserver.observe(container);

    /* ---- animation ---- */
    let animId = 0;

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);

      // Pausa render quando o hero saiu do viewport — economiza GPU/bateria
      // mobile. Continua atualizando uniforms para nao desalinhar quando voltar.
      if (!visibleInViewport) return;

      const { w: cw, h: ch } = getSize();
      const hp = computeHelmetPlacement(cw, ch);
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

          // Verifica cobertura real da máscara a cada 20 frames
          if (autoRevealFrames % 20 === 0) {
            const sx = Math.round(hp.x);
            const sy = Math.round(hp.y);
            const sw = Math.round(hp.size);
            const sh = Math.round(hpH);
            if (sw > 0 && sh > 0) {
              const imgData = helmetMaskCtx.getImageData(sx, sy, sw, sh);
              const px = imgData.data;
              let bright = 0;
              const step = 40 * 4;
              let count = 0;
              for (let i = 0; i < px.length; i += step) {
                bright += px[i]!;
                count++;
              }
              const avg = bright / (count || 1);
              const coverage = avg / 255;

              // Giphy aparece em 75%
              if (coverage >= 0.75) {
                container?.classList.add("helmet-revealed");
              }

              // Revela tudo em 85%
              if (coverage >= 0.85) {
                helmetMaskCtx.fillStyle = "#fff";
                helmetMaskCtx.fillRect(0, 0, helmetMaskCanvas.width, helmetMaskCanvas.height);
                helmetFullyRevealed = true;
              }
            }
          }
        }
        helmetMaskTexture.needsUpdate = true;
      }

      // Render capacete
      if (helmetQuad) {
        hRenderer.render(hScene, hCamera);
      }
    };

    /* ---- resize ----
     * iOS Safari dispara `resize` toda vez que a barra de URL aparece/some,
     * mudando window.innerHeight em ~60-80px. Sem proteção, isso reseta a
     * mascara do capacete e causa flicker no canvas.
     *
     * Estrategia:
     * 1. Threshold: ignora mudancas de altura ≤ 120px se a largura nao mudou
     *    (provavel barra de URL, nao rotacao real)
     * 2. Preserva mascara: copia o canvas 2D antes de redimensionar e desenha
     *    de volta apos resize, escalando proporcionalmente
     * 3. Usa ResizeObserver no container em vez de window.resize, mais preciso
     */
    let lastResizeW = initW;
    let lastResizeH = initH;
    const URL_BAR_THRESHOLD_PX = 120;

    const resize = (force = false) => {
      const { w, h } = getSize();

      // Skip se nada mudou de fato (ou se eh apenas a URL bar do iOS)
      if (!force) {
        const dW = Math.abs(w - lastResizeW);
        const dH = Math.abs(h - lastResizeH);
        if (dW === 0 && dH === 0) return;
        if (dW <= 1 && dH <= URL_BAR_THRESHOLD_PX) return;
      }

      // Preserva mascara antiga antes de redimensionar
      const oldMaskCanvas = document.createElement("canvas");
      oldMaskCanvas.width = helmetMaskCanvas.width;
      oldMaskCanvas.height = helmetMaskCanvas.height;
      oldMaskCanvas.getContext("2d")!.drawImage(helmetMaskCanvas, 0, 0);

      bgRenderer.setSize(w, h, false);
      bgMaterial.uniforms.resolution.value.set(w, h);

      hRenderer.setSize(w, h, false);
      helmetMaskCanvas.width = w;
      helmetMaskCanvas.height = h;
      helmetMaskCtx.fillStyle = "#000";
      helmetMaskCtx.fillRect(0, 0, w, h);
      // Restaura mascara escalada para a nova resolucao
      helmetMaskCtx.drawImage(oldMaskCanvas, 0, 0, w, h);
      helmetMaskTexture.needsUpdate = true;

      if (helmetMaterial) {
        const hDpr = hRenderer.getPixelRatio();
        const hp = computeHelmetPlacement(w, h);
        helmetMaterial.uniforms.u_resolution.value.set(w * hDpr, h * hDpr);
        helmetMaterial.uniforms.u_helmetTopLeft.value.set(hp.x * hDpr, hp.y * hDpr);
        helmetMaterial.uniforms.u_helmetSize.value.set(hp.size * hDpr, hp.size * helmetImgAspect * hDpr);
      }

      lastResizeW = w;
      lastResizeH = h;
    };

    resize(true);

    // ResizeObserver no container — só dispara quando o container muda
    // de tamanho de fato (rotacao, breakpoint), nao em scrolls do iOS.
    const resizeObserver = container
      ? new ResizeObserver(() => resize())
      : null;
    if (container && resizeObserver) resizeObserver.observe(container);

    // Fallback para window.resize com o threshold (cobre browsers antigos)
    const onWindowResize = () => resize();
    window.addEventListener("resize", onWindowResize);
    animId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", onWindowResize);
      resizeObserver?.disconnect();
      visObserver?.disconnect();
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
