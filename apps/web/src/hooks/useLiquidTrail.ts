"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type GlobalUniforms = {
  time: { value: number };
  dTime: { value: number };
  aspect: { value: number };
};

type LiquidTrailOptions = {
  pointerRadius?: number;
  pointerDuration?: number;
  intensity?: number;
};

class BlobTrail {
  renderer: THREE.WebGLRenderer;
  fbTexture: { value: THREE.FramebufferTexture };
  rtOutput: THREE.WebGLRenderTarget;
  rtScene: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  rtCamera: THREE.Camera;
  pointer: THREE.Vector2;
  pointerDown: { value: number };
  private intensity: number;

  constructor(
    renderer: THREE.WebGLRenderer,
    globalUniforms: GlobalUniforms,
    options: LiquidTrailOptions = {}
  ) {
    this.renderer = renderer;
    this.intensity = options.intensity ?? 0.1;
    this.pointer = new THREE.Vector2().setScalar(10);
    this.pointerDown = { value: 1 };

    const w = renderer.domElement.width;
    const h = renderer.domElement.height;

    this.fbTexture = { value: new THREE.FramebufferTexture(w, h) };
    this.rtOutput = new THREE.WebGLRenderTarget(w, h);

    const pointerRadius = options.pointerRadius ?? 0.375;
    const pointerDuration = options.pointerDuration ?? 2.5;
    const intensity = this.intensity;

    const uniforms = {
      pointer: { value: this.pointer },
      pointerDown: this.pointerDown,
      pointerRadius: { value: pointerRadius },
      pointerDuration: { value: pointerDuration },
    };

    const material = new THREE.MeshBasicMaterial({ color: 0x000000 });

    material.onBeforeCompile = (shader) => {
      shader.uniforms.dTime = globalUniforms.dTime;
      shader.uniforms.aspect = globalUniforms.aspect;
      shader.uniforms.pointer = uniforms.pointer;
      shader.uniforms.pointerDown = uniforms.pointerDown;
      shader.uniforms.pointerRadius = uniforms.pointerRadius;
      shader.uniforms.pointerDuration = uniforms.pointerDuration;
      shader.uniforms.fbTexture = this.fbTexture;

      shader.fragmentShader = `
        uniform float dTime;
        uniform float aspect;
        uniform vec2 pointer;
        uniform float pointerDown;
        uniform float pointerRadius;
        uniform float pointerDuration;
        uniform sampler2D fbTexture;

        ${shader.fragmentShader}
      `.replace(
        "#include <color_fragment>",
        `#include <color_fragment>

        float duration = pointerDuration;
        float rVal = texture2D(fbTexture, vUv).r;

        rVal -= clamp(dTime / duration, 0., 0.1);
        rVal = clamp(rVal, 0., 1.);

        float f = 0.;
        if (pointerDown > 0.5) {
          vec2 uv = (vUv - 0.5) * 2. * vec2(aspect, 1.);
          vec2 m = pointer * vec2(aspect, 1.);
          f = 1. - smoothstep(pointerRadius * 0.1, pointerRadius, distance(uv, m));
        }

        rVal += f * ${intensity.toFixed(2)};
        rVal = clamp(rVal, 0., 1.);
        diffuseColor.rgb = vec3(rVal);`
      );
    };

    this.rtScene = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.rtScene.material.defines = { USE_UV: "" };
    this.rtCamera = new THREE.Camera();
  }

  render() {
    this.renderer.setRenderTarget(this.rtOutput);
    this.renderer.render(this.rtScene, this.rtCamera);
    this.renderer.copyFramebufferToTexture(this.fbTexture.value);
    this.renderer.setRenderTarget(null);
  }

  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }

  resetPointer() {
    this.pointer.setScalar(10);
  }

  setSize(width: number, height: number) {
    this.rtOutput.setSize(width, height);
    this.fbTexture.value.dispose();
    this.fbTexture.value = new THREE.FramebufferTexture(width, height);
  }

  dispose() {
    this.rtScene.geometry.dispose();
    this.rtScene.material.dispose();
    this.rtOutput.dispose();
    this.fbTexture.value.dispose();
  }
}

export type LiquidTrailHandle = {
  trail: BlobTrail;
  globalUniforms: GlobalUniforms;
};

/**
 * Creates and manages a BlobTrail instance tied to a WebGL renderer.
 * Returns a ref whose `.current` holds the trail + globalUniforms once initialized.
 */
export function useLiquidTrail(
  renderer: THREE.WebGLRenderer | null,
  options: LiquidTrailOptions = {}
) {
  const handleRef = useRef<LiquidTrailHandle | null>(null);

  useEffect(() => {
    if (!renderer) return;

    const globalUniforms: GlobalUniforms = {
      time: { value: 0 },
      dTime: { value: 0 },
      aspect: { value: renderer.domElement.width / renderer.domElement.height },
    };

    const trail = new BlobTrail(renderer, globalUniforms, options);

    handleRef.current = { trail, globalUniforms };

    return () => {
      trail.dispose();
      handleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderer]);

  return handleRef;
}

export { BlobTrail, type GlobalUniforms, type LiquidTrailOptions };
