'use client';

import { useEffect, useRef } from 'react';
import type { ThemeMode } from '@/types/portfolio';

const MODE_LABELS = ['Raw', 'Grouped', 'Surface', 'Rings', 'Cube'] as const;

interface MorphCore3DProps {
  mode: number;
  onModeChange: (mode: number) => void;
  autoRotate: boolean;
  speed: number;
  theme: ThemeMode;
  accentColors: [[number, number, number], [number, number, number]];
  onTick: (freq?: number) => void;
}

export function MorphCore3D({
  mode,
  onModeChange,
  autoRotate,
  speed,
  theme,
  accentColors,
  onTick,
}: MorphCore3DProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chipTopRef = useRef<HTMLSpanElement | null>(null);
  const chipBotRef = useRef<HTMLSpanElement | null>(null);

  const liveRef = useRef({ mode, autoRotate, speed, theme, accentColors });
  liveRef.current = { mode, autoRotate, speed, theme, accentColors };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = 270;
    const modes: number[][][] = [[], [], [], [], []];
    const rnd = () => Math.random() * 2 - 1;
    const ga = Math.PI * (3 - Math.sqrt(5));
    const V = [
      [-1, -1, -1],
      [1, -1, -1],
      [1, 1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ];
    const E = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];

    for (let i = 0; i < N; i += 1) {
      const k = i % 3;
      const gx = (i % 18) / 8.5 - 1;
      const gz = Math.floor(i / 18) / 7 - 1;
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = ga * i;
      modes[0].push([Math.cos(th) * r, y, Math.sin(th) * r]);
      modes[1].push([(k - 1) * 0.85 + rnd() * 0.2, (k - 1) * -0.45 + rnd() * 0.2, rnd() * 0.28]);
      modes[2].push([gx, Math.sin(gx * 3) * Math.cos(gz * 3) * 0.42, gz]);
      const ri = i % 3;
      const rt = (i / N) * Math.PI * 6;
      const rad = 0.8 + ri * 0.28;
      modes[3].push([
        Math.cos(rt) * rad,
        Math.sin(rt) * rad * (ri === 1 ? 0.35 : -0.45),
        Math.sin(rt) * rad * 0.88,
      ]);
      const edge = i % 12;
      const t = ((i / 12) % 23) / 22;
      const [a, b] = E[edge];
      modes[4].push(V[a].map((v, j) => (v + (V[b][j] - v) * t) * 0.72));
    }

    const curPts = modes[0].map((p) => [...p]);
    let yaw = 0.6;
    let pitch = 0.28;
    let drag: [number, number] | null = null;
    let vel = 0;
    let cW = 0;
    let cH = 0;
    let rafId = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      if (!rect.width) return;
      cW = rect.width;
      cH = rect.height;
      canvas.width = cW * d;
      canvas.height = cH * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }

    function onPointerDown(e: PointerEvent) {
      drag = [e.clientX, e.clientY];
      canvas?.setPointerCapture(e.pointerId);
    }
    function onPointerMove(e: PointerEvent) {
      if (!drag) return;
      const dx = e.clientX - drag[0];
      const dy = e.clientY - drag[1];
      yaw += dx * 0.008;
      pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.007));
      vel = dx * 0.008;
      drag = [e.clientX, e.clientY];
    }
    function onPointerUp() {
      drag = null;
    }

    function onStageMove(e: PointerEvent) {
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (chipTopRef.current) {
        chipTopRef.current.style.transform = `translate(${(mx * 0.09 * 180).toFixed(1)}px, ${(my * 0.09 * 120).toFixed(1)}px)`;
      }
      if (chipBotRef.current) {
        chipBotRef.current.style.transform = `translate(${(mx * -0.07 * 180).toFixed(1)}px, ${(my * -0.07 * 120).toFixed(1)}px)`;
      }
    }

    function loop() {
      rafId = requestAnimationFrame(loop);
      if (document.hidden || !ctx) return;
      if (!cW) resize();
      const st = liveRef.current;

      if (!drag) {
        if (st.autoRotate && !reduced) yaw += st.speed * 0.015 + 0.001;
        yaw += vel;
        vel *= 0.94;
      }

      ctx.clearRect(0, 0, cW, cH);
      const [A, B] = st.accentColors;
      const dark = st.theme === 'dark';
      const s = Math.min(cW, cH) * 0.34;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const sinX = Math.sin(pitch);
      const cosX = Math.cos(pitch);

      const halo = ctx.createRadialGradient(cW / 2, cH / 2, 10, cW / 2, cH / 2, s * 1.45);
      halo.addColorStop(0, `rgba(${A[0]},${A[1]},${A[2]},${dark ? 0.16 : 0.09})`);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cW, cH);

      const projected = curPts
        .map((p, i) => {
          const tgt = modes[st.mode][i];
          for (let j = 0; j < 3; j += 1) {
            p[j] += (tgt[j] - p[j]) * (reduced ? 1 : 0.08);
          }
          const x = p[0] * cosY + p[2] * sinY;
          const z1 = -p[0] * sinY + p[2] * cosY;
          const y = p[1] * cosX - z1 * sinX;
          const Z = p[1] * sinX + z1 * cosX;
          const f = 3.5 / (3.5 - Z);
          return [cW / 2 + x * s * f, cH / 2 + y * s * f, Z, f, i % 3] as const;
        })
        .sort((a, b) => a[2] - b[2]);

      for (const [x, y, z, f, k] of projected) {
        const depth = (z + 1.4) / 2.8;
        ctx.globalAlpha = Math.max(0.18, Math.min(1, 0.25 + depth * 0.78));
        ctx.fillStyle =
          k === 0
            ? `rgb(${A[0]},${A[1]},${A[2]})`
            : k === 1
              ? `rgb(${B[0]},${B[1]},${B[2]})`
              : dark
                ? '#e2e8f0'
                : '#1e293b';
        ctx.beginPath();
        ctx.arc(x, y, (k === 2 ? 2.1 : 3.2) * f, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointermove', onStageMove, { passive: true });
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointermove', onStageMove);
    };
  }, []);

  return (
    <div ref={stageRef} className="hero-spatial hero-load" id="heroSpatial">
      <div className="portrait-float">
        <img src="/assets/photo.jpg" alt="Dibyansu Gouda" />
        <span>Odisha, IN · Builder</span>
      </div>
      <span ref={chipTopRef} className="float-chip fc-top">
        FastAPI &middot; Groq Llama 3.3
      </span>
      <span ref={chipBotRef} className="float-chip fc-bot">
        Next.js 16 &middot; Pandas
      </span>
      <canvas
        ref={canvasRef}
        className="core3d-canvas"
        aria-label="Interactive 3D morphing particle core. Drag to rotate."
      />
      <div className="segmented-pill" role="tablist" aria-label="3D shape modes">
        {MODE_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            className="seg-btn"
            aria-selected={mode === idx}
            onClick={() => {
              onTick(600);
              onModeChange(idx);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
