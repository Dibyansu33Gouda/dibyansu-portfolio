'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ThemeMode, ViewId } from '@/types/portfolio';

const NAV_TABS: Array<{ id: ViewId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'certifications', label: 'Certs' },
  { id: 'skills', label: 'Skills' },
  { id: 'dsa', label: 'DSA' },
  { id: 'notes', label: 'Notes' },
  { id: 'contact', label: 'Contact' },
];

interface TopBarProps {
  activeView: ViewId;
  theme: ThemeMode;
  companionsEnabled: boolean;
  email: string;
  githubUrl: string;
  mobileOpen: boolean;
  onNavigate: (view: ViewId) => void;
  onToggleTheme: () => void;
  onToggleCompanions: () => void;
  onOpenSpot: () => void;
  onCopy: (text: string, msg: string) => void;
  onToggleMobileMenu: () => void;
  onJumpWalkthrough: () => void;
}

export function TopBar({
  activeView,
  theme,
  companionsEnabled,
  email,
  githubUrl,
  mobileOpen,
  onNavigate,
  onToggleTheme,
  onToggleCompanions,
  onOpenSpot,
  onCopy,
  onToggleMobileMenu,
  onJumpWalkthrough,
}: TopBarProps) {
  const [hidden, setHidden] = useState(false);
  const [cascadeOpen, setCascadeOpen] = useState(false);
  const [indStyle, setIndStyle] = useState({ left: 0, width: 0 });
  const tabsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      if (y > 100 && y > lastY + 8) setHidden(true);
      else if (y < lastY - 6 || y <= 40) setHidden(false);
      lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!cascadeOpen) return;
    const close = () => setCascadeOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [cascadeOpen]);

  const measureIndicator = () => {
    const container = tabsRef.current;
    if (!container) return;
    const act = container.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (act) {
      setIndStyle({ left: act.offsetLeft, width: act.offsetWidth });
    }
  };

  useLayoutEffect(() => {
    measureIndicator();
  }, [activeView]);

  useEffect(() => {
    window.addEventListener('resize', measureIndicator);
    const id = window.setTimeout(measureIndicator, 40);
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) measureIndicator();
    });
    return () => {
      active = false;
      window.removeEventListener('resize', measureIndicator);
      window.clearTimeout(id);
    };
  }, [activeView]);

  return (
    <header className={`top-chrome${hidden ? ' is-hidden' : ''}`}>
      <div className="glass-bar">
        <div className="brand-cluster">
          <button type="button" className="brand-btn" onClick={() => onNavigate('home')}>
            <span className="avatar-chip">
              <Image src="/assets/photo.jpg" alt="Dibyansu Gouda" width={26} height={26} priority />
            </span>
            <span className="brand-name">Dibyansu Gouda</span>
          </button>
          <button
            type="button"
            className="island-pill"
            onClick={() => onCopy(email, '✓ Email copied to clipboard')}
          >
            <span className="dot-live" />
            <span>Open</span>
            <span className="extra">&middot; Backend &amp; AI Internships &middot; Copy</span>
          </button>
        </div>

        <nav ref={tabsRef} className="bubble-tabs" id="bubbleTabs" aria-label="Primary routes">
          <div
            className="bubble-indicator"
            style={{ left: `${indStyle.left}px`, width: `${indStyle.width}px` }}
          />
          {NAV_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="bubble-tab"
              aria-selected={activeView === t.id}
              onClick={() => onNavigate(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="bar-actions">
          <button type="button" className="pill-btn desktop-only" onClick={onOpenSpot}>
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span>Ask AI</span>
            <kbd style={{ fontFamily: 'var(--font-sans)', fontSize: 10.5, letterSpacing: '0.02em', opacity: 0.7 }}>⌘K</kbd>
          </button>

          <div className="cascade-wrap desktop-only">
            <button
              type="button"
              className="pill-btn icon-only"
              aria-label="Quick options"
              aria-expanded={cascadeOpen}
              onClick={(e) => {
                e.stopPropagation();
                setCascadeOpen((v) => !v);
              }}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="1" />
                <circle cx="19" cy="12" r="1" />
                <circle cx="5" cy="12" r="1" />
              </svg>
            </button>
            <div className={`cascade-menu${cascadeOpen ? ' open' : ''}`}>
              <button type="button" className="cascade-item" onClick={onJumpWalkthrough}>
                <span className="mono-badge">
                  <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </span>
                <span>Live System Walkthrough</span>
              </button>
              <button type="button" className="cascade-item" onClick={() => onNavigate('notes')}>
                <span className="mono-badge">
                  <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  </svg>
                </span>
                <span>Field Notes &amp; /now</span>
              </button>
              <button
                type="button"
                className="cascade-item"
                onClick={() => window.open(githubUrl, '_blank', 'noopener,noreferrer')}
              >
                <span className="mono-badge">
                  <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <circle cx="18" cy="18" r="3" />
                    <circle cx="6" cy="6" r="3" />
                    <path d="M6 9v12M13 6h3a2 2 0 0 1 2 2v7" />
                  </svg>
                </span>
                <span>GitHub Profile</span>
              </button>
              <button
                type="button"
                className="cascade-item"
                onClick={() => onCopy(email, 'Email copied')}
              >
                <span className="mono-badge">
                  <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </span>
                <span>Copy Email</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className={`pill-btn icon-only${companionsEnabled ? ' companion-active' : ''}`}
            id="companionsToggleBtn"
            onClick={onToggleCompanions}
            aria-label={companionsEnabled ? 'Hide 3D companions' : 'Show 3D companions'}
            aria-pressed={companionsEnabled}
            title={companionsEnabled ? '3D Companions: On' : '3D Companions: Off'}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.85" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 10V4l4 3.2c1-.45 2-.7 3-.7s2 .25 3 .7L19 4v6c1.3 1.4 2 3.1 2 5 0 3.3-4 5-9 5s-9-1.7-9-5c0-1.9.7-3.6 2-5Z" />
              <circle cx="9.2" cy="14" r="1" fill="currentColor" />
              <circle cx="14.8" cy="14" r="1" fill="currentColor" />
            </svg>
          </button>

          <button
            type="button"
            className="pill-btn icon-only"
            id="themeBtn"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark theme"
          >
            {theme === 'dark' ? (
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="ham-btn"
            aria-label="Mobile menu"
            aria-expanded={mobileOpen}
            onClick={onToggleMobileMenu}
          >
            <div className="ham-lines">
              <span />
              <span />
              <span />
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
