'use client';

import { useEffect, useRef } from 'react';
import type { ThemeMode, ViewId } from '@/types/portfolio';

interface HeroBackdropProps {
  activeView: ViewId;
  theme: ThemeMode;
  accentRgb: [number, number, number];
}

export function HeroBackdrop({ activeView, theme, accentRgb }: HeroBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({ activeView, theme, accentRgb });
  stateRef.current = { activeView, theme, accentRgb };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pts = Array.from({ length: 120 }, () => [
      Math.random() * 2 - 1,
      Math.random() * 2 - 1,
      Math.random() * 2 - 1,
    ]);
    let w = 0;
    let h = 0;
    let tick = 0;
    let rafId = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const d = Math.min(1.5, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * d;
      canvas.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }

    function loop() {
      rafId = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (document.hidden || st.activeView !== 'home' || !ctx) return;
      if (!reduced) tick += 0.0018;
      ctx.clearRect(0, 0, w, h);
      const [r, g, b] = st.accentRgb;
      const dark = st.theme === 'dark';

      for (let i = 0; i < pts.length; i += 1) {
        const [x, y, z] = pts[i];
        const rx = x * Math.cos(tick) + z * Math.sin(tick);
        const px = w * 0.5 + rx * w * 0.45;
        const py = h * 0.48 + y * h * 0.42;
        ctx.globalAlpha = 0.08 + (i % 4) * 0.04;
        ctx.fillStyle =
          i % 3 === 0 ? `rgb(${r},${g},${b})` : dark ? '#cbd5e1' : '#334155';
        ctx.beginPath();
        ctx.arc(px, py, 1.3 + (i % 2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    resize();
    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    function onScroll() {
      if (!progressRef.current) return;
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      progressRef.current.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let gx = window.innerWidth / 2;
    let gy = 200;
    let tx = gx;
    let ty = gy;
    let rafActive = false;
    let rafId = 0;

    function step() {
      gx += (tx - gx) * 0.16;
      gy += (ty - gy) * 0.16;
      if (glowRef.current) {
        glowRef.current.style.transform = `translate(${gx}px,${gy}px)`;
      }
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) {
        rafId = requestAnimationFrame(step);
      } else {
        rafActive = false;
      }
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (glowRef.current) glowRef.current.style.opacity = '1';
      if (ringRef.current) {
        ringRef.current.style.opacity = '1';
        ringRef.current.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        const target = e.target as HTMLElement | null;
        ringRef.current.classList.toggle(
          'hovering',
          Boolean(target?.closest('button, a, .card')),
        );
      }
      if (!rafActive) {
        rafActive = true;
        rafId = requestAnimationFrame(step);
      }
      const card = (e.target as HTMLElement | null)?.closest('.card') as HTMLElement | null;
      if (card) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
        card.style.setProperty('--my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <>
      <div className="studio-backdrop" aria-hidden="true">
        <div className="studio-grid" />
        <div className="studio-cone" />
      </div>
      <canvas ref={canvasRef} className="hero-field-canvas" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div ref={progressRef} className="scroll-progress-bar" aria-hidden="true" />
      <div ref={glowRef} className="cursor-glow" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
    </>
  );
}
