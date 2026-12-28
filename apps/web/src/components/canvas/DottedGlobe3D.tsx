'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '@/types/portfolio';

const GLOBE_CITIES = [
  { label: 'Berhampur HQ', yaw: 0.85, pitch: 0.25 },
  { label: 'San Francisco', yaw: 2.4, pitch: 0.35 },
  { label: 'London', yaw: -0.4, pitch: 0.45 },
  { label: 'Tokyo', yaw: 1.6, pitch: 0.2 },
] as const;

function rot3(
  x: number,
  y: number,
  z: number,
  ay: number,
  ax: number,
): [number, number, number] {
  const x1 = x * Math.cos(ay) + z * Math.sin(ay);
  const z1 = -x * Math.sin(ay) + z * Math.cos(ay);
  return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)];
}

interface DottedGlobe3DProps {
  theme: ThemeMode;
  accentRgb: [number, number, number];
  onTick: (freq?: number) => void;
}

export function DottedGlobe3D({ theme, accentRgb, onTick }: DottedGlobe3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeCity, setActiveCity] = useState(0);
  const targetRef = useRef({ yaw: 0.85, pitch: 0.25, theme, accentRgb });
  targetRef.current.theme = theme;
  targetRef.current.accentRgb = accentRgb;

  useEffect(() => {
    const gc = canvasRef.current;
    if (!gc) return;
    const gctx = gc.getContext('2d');
    if (!gctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    gc.style.width = '350px';
    gc.style.height = '350px';
    gc.width = 350 * dpr;
    gc.height = 350 * dpr;
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ga = Math.PI * (3 - Math.sqrt(5));
    const gPts = Array.from({ length: 380 }, (_, i) => {
      const y = 1 - (i / 379) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = i * ga;
      return [
        Math.cos(th) * r,
        y,
        Math.sin(th) * r,
        Math.sin(th * 3.1) * Math.cos(y * 3.7) > 0.18,
      ] as const;
    });

    let gyaw = 0.85;
    let gpitch = 0.25;
    let drag: [number, number] | null = null;
    let gt = 0;
    let rafId = 0;

    function onDown(e: PointerEvent) {
      drag = [e.clientX, e.clientY];
      gc?.setPointerCapture(e.pointerId);
    }
    function onMove(e: PointerEvent) {
      if (!drag) return;
      targetRef.current.yaw += (e.clientX - drag[0]) * 0.01;
      targetRef.current.pitch = Math.max(
        -0.9,
        Math.min(0.9, targetRef.current.pitch + (e.clientY - drag[1]) * 0.01),
      );
      drag = [e.clientX, e.clientY];
    }
    function onUp() {
      drag = null;
    }

    function loop() {
      rafId = requestAnimationFrame(loop);
      if (document.hidden || !gctx) return;
      gt += 0.016;
      if (!drag && !reduced) targetRef.current.yaw += 0.004;
      gyaw += (targetRef.current.yaw - gyaw) * 0.08;
      gpitch += (targetRef.current.pitch - gpitch) * 0.08;

      const W = 350;
      const H = 350;
      const cx = 175;
      const cy = 175;
      const R = 132;
      const [ar, ag, ab] = targetRef.current.accentRgb;
      const dark = targetRef.current.theme === 'dark';

      gctx.clearRect(0, 0, W, H);
      gctx.beginPath();
      gctx.arc(cx, cy, R, 0, Math.PI * 2);
      gctx.strokeStyle = `rgba(${ar},${ag},${ab},0.22)`;
      gctx.lineWidth = 1;
      gctx.stroke();

      for (const [x, y, z, highlight] of gPts) {
        const [rx, ry, rz] = rot3(x, y, z, gyaw, gpitch);
        gctx.globalAlpha = rz > 0 ? (highlight ? 0.45 + rz * 0.5 : 0.2 + rz * 0.4) : 0.06;
        gctx.fillStyle =
          highlight && rz > 0.15
            ? `rgb(${ar},${ag},${ab})`
            : dark
              ? '#cbd5e1'
              : '#334155';
        gctx.beginPath();
        gctx.arc(
          cx + rx * R,
          cy + ry * R,
          rz > 0 ? (highlight ? 2.1 + rz : 1.3 + rz * 0.6) : 0.9,
          0,
          Math.PI * 2,
        );
        gctx.fill();
      }

      gctx.beginPath();
      for (let i = 0; i <= 60; i += 1) {
        const a = (i / 60) * Math.PI * 2;
        const [rx, ry] = rot3(
          Math.cos(a) * 1.2,
          Math.sin(a) * 0.4,
          Math.sin(a) * 0.9,
          gyaw * 0.5,
          gpitch + 0.3,
        );
        if (i === 0) gctx.moveTo(cx + rx * R, cy + ry * R);
        else gctx.lineTo(cx + rx * R, cy + ry * R);
      }
      gctx.globalAlpha = 0.42;
      gctx.strokeStyle = `rgb(${ar},${ag},${ab})`;
      gctx.lineWidth = 1.4;
      gctx.stroke();

      const [bx, by, bz] = rot3(0.55, -0.32, 0.77, gyaw, gpitch);
      if (bz > -0.05) {
        gctx.globalAlpha = 0.28;
        gctx.fillStyle = '#30d158';
        gctx.beginPath();
        gctx.arc(cx + bx * R, cy + by * R, 7 + Math.sin(gt * 4) * 2.5, 0, Math.PI * 2);
        gctx.fill();
        gctx.globalAlpha = 1;
        gctx.beginPath();
        gctx.arc(cx + bx * R, cy + by * R, 4.5, 0, Math.PI * 2);
        gctx.fill();
        gctx.font = '600 11px -apple-system, sans-serif';
        gctx.fillStyle = dark ? '#f5f6f8' : '#111317';
        gctx.fillText('Berhampur HQ', cx + bx * R + 9, cy + by * R + 4);
      }
      gctx.globalAlpha = 1;
    }

    gc.addEventListener('pointerdown', onDown);
    gc.addEventListener('pointermove', onMove);
    gc.addEventListener('pointerup', onUp);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      gc.removeEventListener('pointerdown', onDown);
      gc.removeEventListener('pointermove', onMove);
      gc.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <div className="section globe-wrap" id="globeSec">
      <div className="eyebrow" style={{ justifyContent: 'center' }}>
        Global Collaboration
      </div>
      <h2 className="sec-title">Built in Berhampur. Ready Everywhere.</h2>
      <p className="sec-sub" style={{ margin: '6px auto 0' }}>
        Drag the 360° dotted globe or jump between time zones.
      </p>
      <div className="globe-orbit-stage">
        <svg className="globe-orbit-ring" viewBox="0 0 560 370" fill="none" aria-hidden="true">
          <ellipse
            cx="280"
            cy="185"
            rx="236"
            ry="152"
            stroke="var(--border)"
            strokeDasharray="4 7"
          />
        </svg>
        <div className="orbit-satellite sat-nw">
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          <span>FastAPI</span>
        </div>
        <div className="orbit-satellite sat-ne">
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <rect x="3" y="3" width="18" height="18" rx="3" />
          </svg>
          <span>Next.js 16</span>
        </div>
        <div className="orbit-satellite sat-se">
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
          </svg>
          <span>Llama 3.3</span>
        </div>
        <div className="orbit-satellite sat-sw">
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
          <span>Pandas</span>
        </div>
        <canvas
          ref={canvasRef}
          className="globe-canvas"
          width={350}
          height={350}
          aria-label="360 degree draggable dotted globe"
        />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {GLOBE_CITIES.map((city, idx) => (
          <button
            key={city.label}
            type="button"
            className={`chip-pill${activeCity === idx ? ' active' : ''}`}
            onClick={() => {
              onTick(580);
              setActiveCity(idx);
              targetRef.current.yaw = city.yaw;
              targetRef.current.pitch = city.pitch;
            }}
          >
            {city.label}
          </button>
        ))}
      </div>
    </div>
  );
}
