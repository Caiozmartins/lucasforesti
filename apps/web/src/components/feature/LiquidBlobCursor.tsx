"use client";

import { useEffect, useRef } from "react";

export function LiquidBlobCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (window.matchMedia("(pointer: coarse)").matches) return;

    const container = canvas.closest(".hero-cursor-reveal") as HTMLElement | null;
    if (!container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const mouse = { x: -200, y: -200 };
    const pos = { x: -200, y: -200 };
    let time = 0;
    let animId = 0;
    let active = false;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      canvas.width = width;
      canvas.height = height;
    };

    const onEnter = () => { active = true; };
    const onLeave = () => {
      active = false;
      mouse.x = -200;
      mouse.y = -200;
    };

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const drawBlob = (radius: number) => {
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
    };

    const render = () => {
      time += 0.03;
      ctx.clearRect(0, 0, width, height);

      if (!active && pos.x < -100) {
        animId = requestAnimationFrame(render);
        return;
      }

      const dx = mouse.x - pos.x;
      const dy = mouse.y - pos.y;
      pos.x += dx * 0.12;
      pos.y += dy * 0.12;

      const dist = Math.sqrt(dx * dx + dy * dy);
      const stretch = Math.min(dist * 0.015, 0.6);
      const angle = dist > 0.1 ? Math.atan2(dy, dx) : 0;

      const baseRadius = 80;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(angle);
      ctx.scale(1 + stretch, 1 - stretch);

      drawBlob(baseRadius);

      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

      // Ponto central
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fill();

      animId = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener("resize", resize);
    container.addEventListener("pointerenter", onEnter);
    container.addEventListener("pointerleave", onLeave);
    container.addEventListener("pointermove", onMove);
    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointerleave", onLeave);
      container.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="liquid-blob-cursor"
      aria-hidden
    />
  );
}
