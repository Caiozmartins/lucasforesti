"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";

gsap.registerPlugin(ScrollTrigger);

/* ── Shader background ── */
const BG_VS = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
`;

const BG_FS = `
  varying vec2 vUv;
  uniform float delta;
  uniform float detail;
  uniform vec2 resolution;
  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
  vec3 fade(vec3 t){return t*t*t*(t*(t*6.0-15.0)+10.0);}
  float cnoise(vec3 P){
    vec3 Pi0=floor(P);vec3 Pi1=Pi0+vec3(1.0);
    Pi0=mod(Pi0,289.0);Pi1=mod(Pi1,289.0);
    vec3 Pf0=fract(P);vec3 Pf1=Pf0-vec3(1.0);
    vec4 ix=vec4(Pi0.x,Pi1.x,Pi0.x,Pi1.x);
    vec4 iy=vec4(Pi0.yy,Pi1.yy);
    vec4 iz0=Pi0.zzzz;vec4 iz1=Pi1.zzzz;
    vec4 ixy=permute(permute(ix)+iy);
    vec4 ixy0=permute(ixy+iz0);vec4 ixy1=permute(ixy+iz1);
    vec4 gx0=ixy0/7.0;vec4 gy0=fract(floor(gx0)/7.0)-0.5;gx0=fract(gx0);
    vec4 gz0=vec4(0.5)-abs(gx0)-abs(gy0);vec4 sz0=step(gz0,vec4(0.0));
    gx0-=sz0*(step(0.0,gx0)-0.5);gy0-=sz0*(step(0.0,gy0)-0.5);
    vec4 gx1=ixy1/7.0;vec4 gy1=fract(floor(gx1)/7.0)-0.5;gx1=fract(gx1);
    vec4 gz1=vec4(0.5)-abs(gx1)-abs(gy1);vec4 sz1=step(gz1,vec4(0.0));
    gx1-=sz1*(step(0.0,gx1)-0.5);gy1-=sz1*(step(0.0,gy1)-0.5);
    vec3 g000=vec3(gx0.x,gy0.x,gz0.x);vec3 g100=vec3(gx0.y,gy0.y,gz0.y);
    vec3 g010=vec3(gx0.z,gy0.z,gz0.z);vec3 g110=vec3(gx0.w,gy0.w,gz0.w);
    vec3 g001=vec3(gx1.x,gy1.x,gz1.x);vec3 g101=vec3(gx1.y,gy1.y,gz1.y);
    vec3 g011=vec3(gx1.z,gy1.z,gz1.z);vec3 g111=vec3(gx1.w,gy1.w,gz1.w);
    vec4 norm0=taylorInvSqrt(vec4(dot(g000,g000),dot(g010,g010),dot(g100,g100),dot(g110,g110)));
    g000*=norm0.x;g010*=norm0.y;g100*=norm0.z;g110*=norm0.w;
    vec4 norm1=taylorInvSqrt(vec4(dot(g001,g001),dot(g011,g011),dot(g101,g101),dot(g111,g111)));
    g001*=norm1.x;g011*=norm1.y;g101*=norm1.z;g111*=norm1.w;
    float n000=dot(g000,Pf0);float n100=dot(g100,vec3(Pf1.x,Pf0.yz));
    float n010=dot(g010,vec3(Pf0.x,Pf1.y,Pf0.z));float n110=dot(g110,vec3(Pf1.xy,Pf0.z));
    float n001=dot(g001,vec3(Pf0.xy,Pf1.z));float n101=dot(g101,vec3(Pf1.x,Pf0.y,Pf1.z));
    float n011=dot(g011,vec3(Pf0.x,Pf1.yz));float n111=dot(g111,Pf1);
    vec3 fade_xyz=fade(Pf0);
    vec4 n_z=mix(vec4(n000,n100,n010,n110),vec4(n001,n101,n011,n111),fade_xyz.z);
    vec2 n_yz=mix(n_z.xy,n_z.zw,fade_xyz.y);
    return 2.2*mix(n_yz.x,n_yz.y,fade_xyz.x);
  }
  uniform float u_blueAmount;
  vec3 bgColor=vec3(250.0,248.0,244.0)/255.0;
  vec3 lineColor=vec3(100.0,100.0,100.0)/255.0;
  vec3 blueTop=vec3(27.0,51.0,102.0)/255.0;
  vec3 blueBottom=vec3(58.0,90.0,138.0)/255.0;
  vec3 blueLineColor=vec3(220.0,232.0,255.0)/255.0;
  void main(){
    float timeDelta=delta*0.00008;
    // Aspect-ratio correction: portrait nao estica.
    float aspect=resolution.x/resolution.y;
    vec2 aspectUv=vec2(vUv.x*aspect,vUv.y)*2.0;
    float noise=abs(cnoise(vec3(aspectUv,timeDelta+(detail*0.5))));
    float edge1=smoothstep(0.005,0.0,abs(noise-0.40));
    float edge2=smoothstep(0.005,0.0,abs(noise-0.25));
    float lines=max(edge1,edge2);
    vec3 defaultCol=mix(bgColor,lineColor,lines);
    vec3 blueGradient=mix(blueTop,blueBottom,vUv.y);
    vec3 blueCol=mix(blueGradient,blueLineColor,lines*0.35);
    vec3 col=mix(defaultCol,blueCol,u_blueAmount);
    gl_FragColor=vec4(col,1.0);
  }
`;

/* ── Imagens ── */
type GalleryImage = {
  src: string;
  label: string;
  width: number;
  height: number;
  offsetY: number;
};

const images: GalleryImage[] = [
  { src: "/images/gallery/658853219_18577465366035916_925068077393923241_n.jpg", label: "INTERLAGOS, 2024", width: 350, height: 430, offsetY: 3 },
  { src: "/images/gallery/649235552_18571722136035916_2066166251550327407_n.jpg", label: "GOIANIA, 2024", width: 220, height: 280, offsetY: 42 },
  { src: "/images/gallery/650828858_18097405210978234_5510456177945736467_n.jpg", label: "BASTIDORES, 2024", width: 540, height: 450, offsetY: 6 },
  { src: "/images/gallery/470151529_18476204680035916_3261519837495509613_n.jpg", label: "", width: 315, height: 400, offsetY: 12 },
  { src: "/images/gallery/470142350_18476126710035916_9200543727688614795_n.jpg", label: "", width: 250, height: 333, offsetY: 28 },
  { src: "/images/gallery/470128637_18476471794035916_4993616150316154792_n.jpg", label: "", width: 420, height: 470, offsetY: 5 },
  { src: "/images/gallery/469554618_18475408255035916_2590787904063008636_n.jpg", label: "", width: 260, height: 340, offsetY: 36 },
  { src: "/images/gallery/468666134_18474367396035916_5062402763892510602_n (1).jpg", label: "", width: 365, height: 415, offsetY: 10 },
];

export function HorizontalGallery() {
  const outerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackWrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const col3Ref = useRef<HTMLDivElement>(null);
  const bgMaterialRef = useRef<THREE.ShaderMaterial | null>(null);

  // Three.js background — só renderiza quando visível
  useEffect(() => {
    const c = bgCanvasRef.current;
    if (!c) return;
    const p = c.parentElement!;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: false });
    renderer.setPixelRatio(1);
    renderer.setSize(p.offsetWidth, p.offsetHeight, false);
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = new THREE.ShaderMaterial({
      vertexShader: BG_VS, fragmentShader: BG_FS,
      depthWrite: false, depthTest: false,
      uniforms: {
        delta: { value: 1 },
        detail: { value: 0.5 },
        resolution: { value: new THREE.Vector2(p.offsetWidth, p.offsetHeight) },
        u_blueAmount: { value: 0 },
      },
    });
    bgMaterialRef.current = mat;
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    let id = 0;
    let visible = false;
    let lastRender = 0;
    const TARGET_FPS = 30;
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
    observer.observe(p);

    const onR = () => { renderer.setSize(p.offsetWidth, p.offsetHeight, false); mat.uniforms.resolution.value.set(p.offsetWidth, p.offsetHeight); };
    window.addEventListener("resize", onR);
    id = requestAnimationFrame(anim);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onR);
      cancelAnimationFrame(id);
      mat.dispose();
      renderer.dispose();
      bgMaterialRef.current = null;
    };
  }, []);

  // GSAP
  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;

    const trackWrap = trackWrapRef.current;
    if (!trackWrap) return;

    const ctx = gsap.context(() => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      // Estado inicial: galeria entra de baixo-direita
      gsap.set(trackWrap, { y: vh * 0.6, x: vw * 0.3 });

      // FASE 1: Diagonal de baixo-direita → posição normal
      const prevSection = document.querySelector(".helmet-zoom-scroll") as HTMLElement;
      const triggerEl = prevSection || outer;
      gsap.to(trackWrap, {
        y: 0,
        x: 0,
        ease: "none",
        scrollTrigger: {
          trigger: triggerEl,
          start: prevSection ? "80% top" : "top 80%",
          end: prevSection ? "bottom top" : "top top",
          scrub: 1,
          // Conforme a galeria entra (diagonal slide-in), o background do
          // shader também passa do default (off-white) para o azul, em sync
          // com o progresso da Fase 1.
          onUpdate: (self) => {
            const mat = bgMaterialRef.current;
            if (mat) {
              mat.uniforms.u_blueAmount.value = self.progress;
            }
          },
        },
      });

      // FASE 2: Scroll horizontal + saída + texto
      // 82% do scroll roda o horizontal completo, os 18% restantes
      // fazem o exit transition (fotos sobem + SVG aparece).
      // Sem essa separação, o exit começava antes do horizontal terminar
      // e a última foto nunca chegava a aparecer.
      const HORIZ_PORTION = 0.82;

      // Estado inicial do SVG statement
      gsap.set(".hg-bigquote-section", { opacity: 0, y: 60 });

      ScrollTrigger.create({
        trigger: outer,
        start: "top top",
        end: () => {
          const total = track.scrollWidth - window.innerWidth;
          return `+=${total / HORIZ_PORTION}`;
        },
        pin: true,
        scrub: 1.2,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          const total = track.scrollWidth - window.innerWidth;
          const vhNow = window.innerHeight;
          const vwNow = window.innerWidth;

          // ── Background blue→default transition based on Col 3 position ──
          // Blue starts full, fades out as Col 3 enters and crosses the
          // viewport center. After Col 3 is past, it's fully default.
          const col3 = col3Ref.current;
          const mat = bgMaterialRef.current;
          if (col3 && mat && total > 0) {
            const col3Center = col3.offsetLeft + col3.offsetWidth / 2;
            // Horizontal scroll progress (0→1) at which col3 center is at vw center
            const targetHorizP = (col3Center - vwNow / 2) / total;
            const blueFadeCenter =
              Math.max(0, Math.min(1, targetHorizP)) * HORIZ_PORTION;
            // Janela assimétrica: começa quase ao chegar na col 3, mas
            // estende bem depois pra dar uma transição lenta e gradual.
            const blueFadeStart = Math.max(0, blueFadeCenter - 0.04);
            const blueFadeEnd = Math.min(1, blueFadeCenter + 0.22);

            let blueAmount: number;
            if (p <= blueFadeStart) {
              blueAmount = 1;
            } else if (p >= blueFadeEnd) {
              blueAmount = 0;
            } else {
              const t = (p - blueFadeStart) / (blueFadeEnd - blueFadeStart);
              const eased = t * t * (3 - 2 * t); // smoothstep
              blueAmount = 1 - eased;
            }
            mat.uniforms.u_blueAmount.value = blueAmount;
          }

          if (p <= HORIZ_PORTION) {
            // Fase 1: scroll horizontal puro
            const scrollP = p / HORIZ_PORTION; // 0 → 1
            gsap.set(track, { x: -total * scrollP });
            gsap.set(trackWrap, { y: 0 });
            gsap.set(".hg-bigquote-section", { opacity: 0, y: 60 });
          } else {
            // Fase 2: exit — track travado no fim, fotos sobem, SVG entra
            const t = (p - HORIZ_PORTION) / (1 - HORIZ_PORTION); // 0 → 1
            const exitP = t * t * (3 - 2 * t); // smoothstep
            gsap.set(track, { x: -total });
            gsap.set(trackWrap, { y: -vhNow * 1.2 * exitP });
            gsap.set(".hg-bigquote-section", {
              opacity: t,
              y: 60 * (1 - t),
            });
          }
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="hg-outer" ref={outerRef}>
      <div className="hg-sticky" ref={stickyRef}>
        <canvas ref={bgCanvasRef} className="hg-bg-canvas" aria-hidden />
        <div className="hg-track-wrap" ref={trackWrapRef}>
          <div className="hg-track" ref={trackRef}>
            {/* Col 1 — stacked */}
            <div className="hg-col">
              <GalleryItem img={images[0]} />
              <GalleryItem img={images[1]} />
            </div>

            <div className="hg-spacer" aria-hidden />

            {/* Col 2 — single large */}
            <div className="hg-col hg-col--center">
              <GalleryItem img={images[2]} />
            </div>

            <div className="hg-spacer hg-spacer--half" aria-hidden />

            {/* Col 3 — stacked (trigger point para o background voltar do azul) */}
            <div className="hg-col" ref={col3Ref}>
              <GalleryItem img={images[3]} />
              <GalleryItem img={images[4]} />
            </div>

            <div className="hg-spacer" aria-hidden />

            {/* Col 4 — single large */}
            <div className="hg-col hg-col--center">
              <GalleryItem img={images[5]} />
            </div>

            <div className="hg-spacer hg-spacer--half" aria-hidden />

            {/* Col 5 — stacked */}
            <div className="hg-col">
              <GalleryItem img={images[6]} />
              <GalleryItem img={images[7]} />
            </div>

            {/* Spacer para garantir que a última foto não seja cortada */}
            <div style={{ flex: "0 0 auto", width: "10vw" }} aria-hidden />
          </div>
        </div>

        {/* SVG statement — aparece durante saída das fotos */}
        <div className="hg-bigquote-section">
          <img
            src="/images/Group 12.svg"
            alt="Manifesto tipografico Lucas Foresti"
            className="hg-statement-img"
          />
        </div>
      </div>
    </div>
  );
}

function GalleryItem({ img }: { img: GalleryImage }) {
  return (
    <div className="hg-item" style={{ width: img.width }}>
      {img.label ? <span className="hg-eyebrow">{img.label}</span> : null}
      <div className="hg-img-w" style={{ height: img.height }}>
        <Image
          src={img.src}
          alt={img.label || ""}
          fill
          sizes="540px"
          style={{ objectFit: "cover" }}
        />
      </div>
    </div>
  );
}
