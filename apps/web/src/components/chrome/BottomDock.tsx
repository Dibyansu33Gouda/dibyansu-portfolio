'use client';

import { useEffect, useRef, useState } from 'react';
import type { ViewId } from '@/types/portfolio';

interface BottomDockProps {
  activeView: ViewId;
  soundOn: boolean;
  onNavigate: (view: ViewId) => void;
  onOpenAi: () => void;
  onToggleSound: () => void;
}

const DOCK_ROUTES: Array<{ id: ViewId; label: string; icon: React.ReactNode }> = [
  {
    id: 'home',
    label: 'Home',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <path d="M9 21v-7h6v7" />
      </svg>
    ),
  },
  {
    id: 'projects',
    label: 'Projects',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'certifications',
    label: 'Certs',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="5" />
        <path d="m9 13-1 8 4-2 4 2-1-8" />
      </svg>
    ),
  },
  {
    id: 'skills',
    label: 'Skills',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M3 3v18h18" />
        <path d="M7 15l4-5 3 3 5-6" />
      </svg>
    ),
  },
  {
    id: 'dsa',
    label: 'DSA',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
      </svg>
    ),
  },
  {
    id: 'contact',
    label: 'Contact',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    ),
  },
];

export function BottomDock({
  activeView,
  soundOn,
  onNavigate,
  onOpenAi,
  onToggleSound,
}: BottomDockProps) {
  const dockRef = useRef<HTMLElement | null>(null);
  const [bouncedId, setBouncedId] = useState<ViewId | null>(null);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const tiles = Array.from(dock.querySelectorAll<HTMLButtonElement>('.dock-tile'));
    tiles.forEach((t) => {
      t.style.transition =
        'transform 0.16s ease-out, background-color 0.2s, color 0.2s, border-color 0.2s';
    });

    function onMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || !dock) return;
      const r = dock.getBoundingClientRect();
      const mx = e.clientX - r.left;
      tiles.forEach((t) => {
        const tr = t.getBoundingClientRect();
        const d = Math.abs(mx - (tr.left - r.left + tr.width / 2));
        const s = 1 + 0.45 * Math.exp(-(d * d) / (2 * 52 * 52));
        t.style.transform = `translateY(${-((s - 1) * 20).toFixed(1)}px) scale(${s.toFixed(3)})`;
        t.style.zIndex = s > 1.2 ? '4' : '1';
      });
    }
    function onLeave() {
      tiles.forEach((t) => {
        t.style.transform = '';
        t.style.zIndex = '1';
      });
    }

    dock.addEventListener('pointermove', onMove);
    dock.addEventListener('pointerleave', onLeave);
    return () => {
      dock.removeEventListener('pointermove', onMove);
      dock.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className="dock-wrap">
      <nav ref={dockRef} className="glass-dock" id="glassDock" aria-label="Bottom dock">
        {DOCK_ROUTES.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`dock-tile${isActive ? ' active' : ''}${bouncedId === item.id ? ' bounce' : ''}`}
              data-ctx="dock"
              data-view={item.id}
              aria-label={item.label}
              onClick={() => {
                setBouncedId(item.id);
                window.setTimeout(() => setBouncedId((prev) => (prev === item.id ? null : prev)), 500);
                onNavigate(item.id);
              }}
            >
              <span className="dock-tip">{item.label}</span>
              {item.icon}
            </button>
          );
        })}

        <span className="dock-sep" aria-hidden="true" />

        <button type="button" className="dock-tile util" onClick={onOpenAi} aria-label="Ask AI Copilot">
          <span className="dock-tip">Ask AI · ⌘K</span>
          <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
            <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
          </svg>
        </button>

        <button
          type="button"
          className={`dock-tile util${soundOn ? '' : ' muted'}`}
          onClick={onToggleSound}
          aria-label="Toggle click sound"
        >
          <span className="dock-tip">Click Sound</span>
          <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
        </button>
      </nav>
    </div>
  );
}
