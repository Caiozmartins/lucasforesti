"use client";

import { useEffect, useRef } from "react";

type Line = {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  width: number;
};

export function HeroSpeedLines() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    const lines: Line[] = [];
    const LINE_COUNT = 40;
    const ANGLE = -25 * (Math.PI / 180); // diagonal angle

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas!.width = window.innerWidth * dpr;
      canvas!.height = window.innerHeight * dpr;
      canvas!.style.width = `${window.innerWidth}px`;
      canvas!.style.height = `${window.innerHeight}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnLine(): Line {
      const w = window.innerWidth;
      const h = window.innerHeight;
      return {
        x: Math.random() * w * 1.4 - w * 0.2,
        y: -Math.random() * h * 0.3,
        length: 60 + Math.random() * 180,
        speed: 1.2 + Math.random() * 3,
        opacity: 0.03 + Math.random() * 0.09,
        width: 0.5 + Math.random() * 1.2,
      };
    }

    // Init lines spread across the screen
    for (let i = 0; i < LINE_COUNT; i++) {
      const line = spawnLine();
      line.y = Math.random() * window.innerHeight * 1.3;
      lines.push(line);
    }

    resize();
    window.addEventListener("resize", resize);

    function draw() {
      const w = window.innerWidth;
      const h = window.innerHeight;

      ctx!.clearRect(0, 0, w, h);

      const cosA = Math.cos(ANGLE);
      const sinA = Math.sin(ANGLE);

      for (const line of lines) {
        line.x += line.speed * cosA * 0.6;
        line.y -= line.speed * sinA * 0.6 + line.speed;

        // Reset when line exits bottom
        if (line.y > h + line.length) {
          Object.assign(line, spawnLine());
        }

        const endX = line.x + cosA * line.length;
        const endY = line.y + sinA * line.length;

        ctx!.beginPath();
        ctx!.moveTo(line.x, line.y);
        ctx!.lineTo(endX, endY);
        ctx!.strokeStyle = `rgba(162, 200, 240, ${line.opacity})`;
        ctx!.lineWidth = line.width;
        ctx!.lineCap = "round";
        ctx!.stroke();
      }

      animationId = requestAnimationFrame(draw);
    }

    animationId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="hero-speed-lines"
      aria-hidden
    />
  );
}
