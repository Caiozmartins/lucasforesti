"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec3 u_color;
  uniform vec3 u_bgColor;
  uniform float u_intensity;
  varying vec2 vUv;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod289(i);
    vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
              + i.y + vec4(0.0, i1.y, i2.y, 1.0))
              + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float map(vec2 p) {
    float speed = mix(0.02, 0.15, u_intensity * 0.5);
    float warpStrength = mix(0.2, 2.0, u_intensity * 0.5);

    float t = u_time * speed;
    vec3 q = vec3(p * 2.5, t);

    vec3 warp1 = vec3(
      snoise(q + vec3(0.0, 0.0, t * 1.2)),
      snoise(q + vec3(5.2, 1.3, t * 0.8)),
      0.0
    );

    vec3 warp2 = vec3(
      snoise(q + warp1 * warpStrength + vec3(1.7, 9.2, t * 1.5)),
      snoise(q + warp1 * warpStrength + vec3(8.3, 2.8, t * 1.1)),
      0.0
    );

    return snoise(q + warp2 * warpStrength * 0.8);
  }

  vec3 calcNormal(vec2 p) {
    const float eps = 0.005;
    float h0 = map(p);
    float hx = map(p + vec2(eps, 0.0));
    float hy = map(p + vec2(0.0, eps));
    return normalize(vec3(h0 - hx, h0 - hy, eps * 1.5));
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    p.x *= u_resolution.x / u_resolution.y;

    vec3 n = calcNormal(p);
    vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));

    vec3 lightDir1 = normalize(vec3(1.0, 1.2, 0.6));
    vec3 lightDir2 = normalize(vec3(-1.2, -0.8, 0.4));
    vec3 lightDirTop = normalize(vec3(0.0, 1.0, 0.1));

    float envFactor = smoothstep(-0.6, 1.0, n.y);
    vec3 envColor = mix(u_bgColor, u_color * 1.3, envFactor);

    float cavity = smoothstep(-0.1, 0.9, n.z);
    envColor *= cavity;

    vec3 ref1 = reflect(-lightDir1, n);
    vec3 ref2 = reflect(-lightDir2, n);
    vec3 refTop = reflect(-lightDirTop, n);

    float spec1 = pow(max(dot(viewDir, ref1), 0.0), 256.0) * 3.0;
    float spec2 = pow(max(dot(viewDir, ref2), 0.0), 128.0) * 1.5;
    float specTop = pow(max(dot(viewDir, refTop), 0.0), 512.0) * 2.5;

    float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 5.0);

    vec3 finalColor = envColor;
    finalColor += vec3(1.0) * spec1;
    finalColor += vec3(1.0) * spec2;
    finalColor += vec3(1.0) * specTop;
    finalColor += vec3(1.0) * fresnel * 1.2;

    finalColor = smoothstep(0.0, 1.1, finalColor);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const DEFAULT_COLOR = "#b0b5ba";
const DEFAULT_BG_COLOR = "#050505";
const DEFAULT_INTENSITY = 0.8;

export function HeroLiquidMetal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const scene = new THREE.Scene();

    const uniforms = {
      u_time: { value: 0.0 },
      u_resolution: {
        value: new THREE.Vector2(window.innerWidth, window.innerHeight),
      },
      u_color: { value: new THREE.Color(DEFAULT_COLOR) },
      u_bgColor: { value: new THREE.Color(DEFAULT_BG_COLOR) },
      u_intensity: { value: DEFAULT_INTENSITY },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();
    let animationId: number;

    function animate() {
      animationId = requestAnimationFrame(animate);
      uniforms.u_time.value += clock.getDelta();
      renderer.render(scene, camera);
    }

    animate();

    function handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      uniforms.u_resolution.value.set(w, h);
    }

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="hero-liquid-metal"
      aria-hidden
    />
  );
}
