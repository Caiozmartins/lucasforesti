"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/* ---------- textura glow ---------- */
function createGlowTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.15, "rgba(200,220,255,0.9)");
  g.addColorStop(0.4, "rgba(100,140,255,0.3)");
  g.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/* ---------- shaders para partículas ---------- */
const PARTICLE_VS = `
  attribute float baseSize;
  attribute vec3 customColor;
  attribute float revealed;

  varying vec3 vColor;
  varying float vRevealed;

  void main() {
    vColor = customColor;
    vRevealed = revealed;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    gl_PointSize = baseSize * (500.0 / -mvPosition.z);
  }
`;

const PARTICLE_FS = `
  uniform sampler2D u_map;

  varying vec3 vColor;
  varying float vRevealed;

  void main() {
    if (vRevealed < 0.01) discard;

    vec4 texel = texture2D(u_map, gl_PointCoord);

    gl_FragColor = vec4(vColor * texel.rgb, texel.a * vRevealed);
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
const PARTICLE_COUNT = 20000;
const SPIRAL_ARMS = 4;
const REVEAL_RADIUS_BASE = 220;

// Valores de referência capturados na tela de dev (1440px de largura)
const REF_W = 1440;

function computeRevealRadius(containerW: number, dpr: number) {
  return REVEAL_RADIUS_BASE * (containerW / REF_W) * dpr;
}

const EASING = 0.08;
const INTERACTION_RADIUS = 200;
const LIFT_HEIGHT = 120;
const REVEAL_WORLD_RADIUS = 180; // raio em world-space para revelar partículas

const HELMET_X_BASE = 380;
const HELMET_Y_BASE = 130;
const HELMET_SIZE_BASE = 700;

function computeHelmetPlacement(containerW: number) {
  const scale = containerW / REF_W;
  return {
    x: HELMET_X_BASE * scale,
    y: HELMET_Y_BASE * scale,
    size: HELMET_SIZE_BASE * scale,
  };
}

export function HeroBackground() {
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const helmetCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const particleCanvas = particleCanvasRef.current;
    const helmetCanvas = helmetCanvasRef.current;
    if (!particleCanvas || !helmetCanvas) return;

    const container = particleCanvas.closest(".hero-cursor-reveal") as HTMLElement | null;
    if (container) container.style.cursor = "none";

    const getSize = () => {
      const r = container?.getBoundingClientRect();
      return {
        w: r ? Math.round(r.width) : window.innerWidth,
        h: r ? Math.round(r.height) : window.innerHeight,
      };
    };

    const { w: initW, h: initH } = getSize();

    /* ======== RENDERER 1: Partículas (z-index 0) ======== */
    const pScene = new THREE.Scene();
    const pCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
    pCamera.position.z = 420;

    const pRenderer = new THREE.WebGLRenderer({ canvas: particleCanvas, alpha: true, antialias: false });
    pRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    pRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    pRenderer.toneMappingExposure = 1.4;
    pRenderer.setSize(initW, initH, false);

    const composer = new EffectComposer(pRenderer);
    composer.setSize(initW, initH);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    composer.addPass(new RenderPass(pScene, pCamera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 1.6, 0.7, 0.1);
    composer.addPass(bloomPass);

    // Mouse uniform compartilhado
    const mouseUniform = new THREE.Vector2(-9999, -9999);

    // Geometria das partículas
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const basePositions = new Float32Array(PARTICLE_COUNT * 3);
    const baseSizes = new Float32Array(PARTICLE_COUNT);
    const customColors = new Float32Array(PARTICLE_COUNT * 3);
    const phases = new Float32Array(PARTICLE_COUNT);
    const revealed = new Float32Array(PARTICLE_COUNT); // starts at 0, painted to 1 by cursor

    const colorA = new THREE.Color(0x4488ff); // azul
    const colorB = new THREE.Color(0xd0d8e8); // prata brilhante
    const colorC = new THREE.Color(0xffffff); // branco
    const tmpColor = new THREE.Color();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const arm = i % SPIRAL_ARMS;
      const armAngle = (arm / SPIRAL_ARMS) * Math.PI * 2;
      const distance = Math.pow(Math.random(), 0.6) * 800;
      const spiralAngle = distance * 0.004 + armAngle;
      const spread = distance * 0.35;

      const x = Math.cos(spiralAngle) * distance + (Math.random() - 0.5) * spread;
      const y = Math.sin(spiralAngle) * distance * 0.7 + (Math.random() - 0.5) * spread;
      const z = (Math.random() - 0.5) * spread * 0.4;

      positions[i3] = x; positions[i3 + 1] = y; positions[i3 + 2] = z;
      basePositions[i3] = x; basePositions[i3 + 1] = y; basePositions[i3 + 2] = z;

      const t = distance / 800;
      if (t < 0.5) tmpColor.lerpColors(colorA, colorB, t * 2);
      else tmpColor.lerpColors(colorB, colorC, (t - 0.5) * 2);
      tmpColor.offsetHSL((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1);
      customColors[i3] = tmpColor.r; customColors[i3 + 1] = tmpColor.g; customColors[i3 + 2] = tmpColor.b;

      baseSizes[i] = 3 + Math.random() * 6 * (1 - t * 0.5);
      phases[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("basePosition", new THREE.BufferAttribute(basePositions, 3));
    geometry.setAttribute("baseSize", new THREE.BufferAttribute(baseSizes, 1));
    geometry.setAttribute("customColor", new THREE.BufferAttribute(customColors, 3));
    geometry.setAttribute("phase", new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute("revealed", new THREE.BufferAttribute(revealed, 1));

    const glowTexture = createGlowTexture();
    const particleMaterial = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VS,
      fragmentShader: PARTICLE_FS,
      uniforms: {
        u_map: { value: glowTexture },
      },
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });

    const particles = new THREE.Points(geometry, particleMaterial);
    particles.rotation.x = 0.15;
    particles.rotation.y = 0.1;
    pScene.add(particles);

    /* ======== RENDERER 2: Capacete (z-index 2) ======== */
    const hRenderer = new THREE.WebGLRenderer({ canvas: helmetCanvas, alpha: true, antialias: true });
    hRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    hRenderer.setSize(initW, initH, false);

    const hScene = new THREE.Scene();
    const hCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let helmetMaterial: THREE.ShaderMaterial | null = null;
    let helmetQuad: THREE.Mesh | null = null;
    let helmetImgAspect = 1;

    const helmetMaskCanvas = document.createElement("canvas");
    helmetMaskCanvas.width = initW;
    helmetMaskCanvas.height = initH;
    const helmetMaskCtx = helmetMaskCanvas.getContext("2d")!;
    helmetMaskCtx.fillStyle = "#000";
    helmetMaskCtx.fillRect(0, 0, initW, initH);

    const helmetMaskTexture = new THREE.CanvasTexture(helmetMaskCanvas);
    helmetMaskTexture.minFilter = THREE.LinearFilter;
    helmetMaskTexture.magFilter = THREE.LinearFilter;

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

    /* ---- Raycaster + Plane invisível no Z=0 ---- */
    const raycaster = new THREE.Raycaster();
    const mouseNDC = new THREE.Vector2();
    const interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const mouseWorldPos = new THREE.Vector3();
    const localMousePos = new THREE.Vector3();
    const _invMatrix = new THREE.Matrix4();
    let hasMouseHit = false;

    /* ---- mouse tracking ---- */
    const smoothMouse = { x: -9999, y: -9999 };
    const targetMouse = { x: -9999, y: -9999 };
    let mouseInside = false;

    const onPointerMove = (e: PointerEvent) => {
      const r = container?.getBoundingClientRect();
      targetMouse.x = r ? e.clientX - r.left : e.clientX;
      targetMouse.y = r ? e.clientY - r.top : e.clientY;
      mouseInside = true;
    };

    const onPointerLeave = () => { mouseInside = false; };

    (container || window).addEventListener("pointermove", onPointerMove as EventListener);
    (container || particleCanvas).addEventListener("pointerleave", onPointerLeave as EventListener);

    /* ---- animation ---- */
    const startTime = performance.now();
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) * 0.001;

      particles.rotation.z = elapsed * 0.025;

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

      // Atualiza uniform compartilhado
      const dpr = pRenderer.getPixelRatio();
      if (mouseInside) {
        mouseUniform.set(smoothMouse.x * dpr, (getSize().h - smoothMouse.y) * dpr);
      } else {
        mouseUniform.set(-9999, -9999);
      }

      // Projeta mouse no plano Z=0 via Raycaster
      hasMouseHit = false;
      if (mouseInside) {
        const { w, h } = getSize();
        mouseNDC.set((smoothMouse.x / w) * 2 - 1, -(smoothMouse.y / h) * 2 + 1);
        raycaster.setFromCamera(mouseNDC, pCamera);
        const hit = raycaster.ray.intersectPlane(interactionPlane, mouseWorldPos);
        if (hit) {
          particles.updateMatrixWorld();
          _invMatrix.copy(particles.matrixWorld).invert();
          localMousePos.copy(mouseWorldPos).applyMatrix4(_invMatrix);
          hasMouseHit = true;
        }
      }

      // Ondulação + elevação Z + reveal pelo cursor
      const posArr = geometry.attributes.position.array as Float32Array;
      const baseArr = geometry.attributes.basePosition.array as Float32Array;
      const phaseArr = geometry.attributes.phase.array as Float32Array;
      const revArr = geometry.attributes.revealed.array as Float32Array;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const bx = baseArr[i3]; const by = baseArr[i3 + 1]; const bz = baseArr[i3 + 2];
        const phase = phaseArr[i];

        const waveX = Math.sin(elapsed * 0.6 + by * 0.008 + phase) * 12;
        const waveY = Math.sin(elapsed * 1.2 + bx * 0.015 + phase * 0.3) * 20;
        const waveZ = Math.cos(elapsed * 0.9 + bx * 0.01 + by * 0.01 + phase * 0.2) * 18;

        const targetX = bx + waveX;
        const targetY = by + waveY;

        // Elevação Z (morro/bolha) — somente eixo Z
        let liftZ = 0;
        if (hasMouseHit) {
          const dx = targetX - localMousePos.x;
          const dy = targetY - localMousePos.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < INTERACTION_RADIUS) {
            const normalized = dist / INTERACTION_RADIUS;
            const force = (Math.cos(normalized * Math.PI) + 1) / 2;
            liftZ = force * LIFT_HEIGHT;
          }

          // Reveal: pinta partículas permanentemente quando o cursor passa perto
          if (dist < REVEAL_WORLD_RADIUS && revArr[i] < 1) {
            const revealStrength = 1 - (dist / REVEAL_WORLD_RADIUS);
            revArr[i] = Math.min(1, revArr[i] + revealStrength * 0.15);
          }
        }

        const targetZ = bz + waveZ + liftZ;

        posArr[i3] += (targetX - posArr[i3]) * EASING;
        posArr[i3 + 1] += (targetY - posArr[i3 + 1]) * EASING;
        posArr[i3 + 2] += (targetZ - posArr[i3 + 2]) * EASING;
      }

      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.revealed.needsUpdate = true;

      // Render partículas com bloom
      composer.render();

      // Pinta trail do cursor na máscara do capacete (permanente)
      if (mouseInside && smoothMouse.x > -1000) {
        const { w: cw } = getSize();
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

      pCamera.aspect = w / h;
      pCamera.updateProjectionMatrix();
      pRenderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);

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
      (container || particleCanvas).removeEventListener("pointerleave", onPointerLeave as EventListener);
      cancelAnimationFrame(animId);
      if (container) container.style.cursor = "";
      geometry.dispose();
      particleMaterial.dispose();
      helmetMaterial?.dispose();
      if (helmetQuad) helmetQuad.geometry.dispose();
      helmetMaskTexture.dispose();
      glowTexture.dispose();
      composer.dispose();
      pRenderer.dispose();
      hRenderer.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={particleCanvasRef} className="hero-bg-canvas" aria-hidden />
      <canvas ref={helmetCanvasRef} className="hero-helmet-canvas" aria-hidden />
    </>
  );
}
