'use client';

import { useEffect, useState } from 'react';
import type { ViewId } from '@/types/portfolio';

const RAIL_SECTIONS = [
  { id: 'heroSec', label: 'Hero & 3D' },
  { id: 'manifestoSec', label: 'Manifesto' },
  { id: 'bentoSec', label: 'Showcase' },
  { id: 'milestonesSec', label: 'Milestones' },
  { id: 'globeSec', label: '360° Globe' },
  { id: 'architectureSec', label: 'Architecture X-Ray' },
] as const;

interface SideRailProps {
  activeView: ViewId;
  onTick: (freq?: number) => void;
}

export function SideRail({ activeView, onTick }: SideRailProps) {
  const [activeSec, setActiveSec] = useState<string>('heroSec');

  useEffect(() => {
    if (activeView !== 'home') return;
    function updateSpy() {
      let current = 'heroSec';
      if (window.scrollY >= 140) {
        const cut = window.innerHeight * 0.42;
        for (const sec of RAIL_SECTIONS) {
          const el = document.getElementById(sec.id);
          if (el && el.getBoundingClientRect().top <= cut) {
            current = sec.id;
          }
        }
      }
      setActiveSec(current);
    }
    window.addEventListener('scroll', updateSpy, { passive: true });
    updateSpy();
    return () => window.removeEventListener('scroll', updateSpy);
  }, [activeView]);

  if (activeView !== 'home') return null;

  return (
    <aside className="side-rail" id="homeSideRail" aria-label="Home sections">
      {RAIL_SECTIONS.map((sec) => (
        <button
          key={sec.id}
          type="button"
          className={`rail-btn${activeSec === sec.id ? ' active' : ''}`}
          onClick={() => {
            onTick(520);
            document
              .getElementById(sec.id)
              ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
        >
          {sec.label}
        </button>
      ))}
    </aside>
  );
}
