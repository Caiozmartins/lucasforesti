"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BlobTrail, type GlobalUniforms } from "@/hooks/useLiquidTrail";

const INTERACTIVE_SELECTOR =
  "a, button, [role='button'], input:not([type='hidden']), select, textarea, summary";

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT = `
  uniform sampler2D u_trail;
  uniform float u_time;
  uniform vec2 u_resolution;

  varying vec2 vUv;

  vec3 calcNormal(vec2 p) {
    float eps = 1.0 / max(u_resolution.x, u_resolution.y);
    float h0 = texture2D(u_trail, p).r;
    float hx = texture2D(u_trail, p + vec2(eps, 0.0)).r;
    float hy = texture2D(u_trail, p + vec2(0.0, eps)).r;
    return normalize(vec3(h0 - hx, h0 - hy, eps * 2.0));
  }

  void main() {
    float trail = texture2D(u_trail, vUv).r;

    if (trail < 0.005) {
      discard;
    }

    vec3 n = calcNormal(vUv);
    vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));

    vec3 lightDir1 = normalize(vec3(1.0, 1.2, 0.6));
    vec3 lightDir2 = normalize(vec3(-1.2, -0.8, 0.4));
    vec3 lightDirTop = normalize(vec3(0.0, 1.0, 0.1));

    vec3 ref1 = reflect(-lightDir1, n);
    vec3 ref2 = reflect(-lightDir2, n);
    vec3 refTop = reflect(-lightDirTop, n);

    float spec1 = pow(max(dot(viewDir, ref1), 0.0), 256.0) * 2.5;
    float spec2 = pow(max(dot(viewDir, ref2), 0.0), 128.0) * 1.2;
    float specTop = pow(max(dot(viewDir, refTop), 0.0), 512.0) * 2.0;

    float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 4.0);

    vec3 baseColor = vec3(0.75, 0.8, 0.86);
    float envFactor = smoothstep(-0.6, 1.0, n.y);
    vec3 envColor = mix(vec3(0.02), baseColor * 1.2, envFactor);

    vec3 finalColor = envColor * trail;
    finalColor += vec3(1.0) * spec1;
    finalColor += vec3(1.0) * spec2;
    finalColor += vec3(1.0) * specTop;
    finalColor += vec3(1.0) * fresnel * 0.9;

    finalColor = smoothstep(0.0, 1.1, finalColor);

    float alpha = smoothstep(0.0, 0.15, trail) * 0.65;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export function LiquidDistortionCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const body = document.body;
    body.classList.add("liquid-cursor-active");

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    const globalUniforms: GlobalUniforms = {
      time: { value: 0 },
      dTime: { value: 0 },
      aspect: { value: window.innerWidth / window.innerHeight },
    };

    const trail = new BlobTrail(renderer, globalUniforms, {
      pointerRadius: 0.375,
      pointerDuration: 2.5,
      intensity: 0.1,
    });

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        u_trail: { value: trail.rtOutput.texture },
        u_time: globalUniforms.time,
        u_resolution: {
          value: new THREE.Vector2(window.innerWidth, window.innerHeight),
        },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    const clock = new THREE.Clock();
    const mouse = new THREE.Vector2();
    let isHovering = false;
    let currentRadius = 0.375;
    const targetRadius = { value: 0.375 };

    const handleMove = (event: PointerEvent) => {
      mouse.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1
      );
      trail.setPointer(mouse.x, mouse.y);

      // Check hover state
      const target = event.target;
      if (target instanceof Element) {
        const next = Boolean(target.closest(INTERACTIVE_SELECTOR));
        if (next !== isHovering) {
          isHovering = next;
          targetRadius.value = next ? 0.6 : 0.375;
        }
      }
    };

    const handleLeave = () => {
      trail.resetPointer();
      isHovering = false;
      targetRadius.value = 0.375;
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      trail.setSize(w, h);
      globalUniforms.aspect.value = w / h;
      material.uniforms.u_resolution.value.set(w, h);
    };

    let animationId: number;

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      globalUniforms.time.value += delta;
      globalUniforms.dTime.value = delta;

      // Lerp pointer radius for hover bloom
      currentRadius += (targetRadius.value - currentRadius) * 0.08;

      trail.render();
      renderer.render(scene, camera);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerleave", handleLeave);
    window.addEventListener("resize", handleResize);
    animationId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("resize", handleResize);
      body.classList.remove("liquid-cursor-active");
      trail.dispose();
      material.dispose();
      quad.geometry.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="liquid-distortion-cursor"
      aria-hidden
    />
  );
}
