'use client';

import { useEffect, useRef, useState } from 'react';
import type { ViewId } from '@/types/portfolio';

interface HomeClosingFooterProps {
  email: string;
  githubUrl: string;
  linkedinUrl?: string;
  onCopy: (text: string, msg: string) => void;
  onNavigate: (view: ViewId, caseSlug?: string) => void;
  onTick: (freq?: number) => void;
}

const DEFAULT_LINKEDIN_URL = 'https://linkedin.com/in/dibyansu-gouda';

function formatIstHm(): string {
  try {
    return new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--';
  }
}

export function HomeClosingFooter({
  email,
  githubUrl,
  linkedinUrl = DEFAULT_LINKEDIN_URL,
  onCopy,
  onNavigate,
  onTick,
}: HomeClosingFooterProps) {
  const [copied, setCopied] = useState(false);
  const [istHm, setIstHm] = useState('--:--');
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => setIstHm(formatIstHm());
    const initTimer = window.setTimeout(sync, 0);
    const intervalId = window.setInterval(sync, 15000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = () => {
    onTick(700);
    onCopy(email, '✓ Email copied to clipboard');
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleBackToTop = () => {
    onTick(620);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  const handleViewJump = (view: ViewId) => {
    onTick(600);
    onNavigate(view);
  };

  return (
    <footer
      id="closingFooter"
      className="home-closing-wrap reveal-section"
      aria-label="Closing sign-off and portfolio telemetry footer"
    >
      <div className="home-closing-card">
        <div className="home-closing-ambient" aria-hidden="true" />

        {/* Top Row: Grounded Personal Sign-Off + Quick Utility Actions */}
        <div className="home-closing-top">
          <div className="home-closing-copy">
            <p className="home-closing-eyebrow">END OF STREAM · BERHAMPUR, ODISHA</p>
            <h2 className="home-closing-headline">Thanks for stopping by.</h2>
            <p className="home-closing-bio">
              B.Tech CSE (3rd Sem) at NIST University · Building applied AI systems, FastAPI
              pipelines, and spatial web craft.
            </p>
          </div>

          <div className="home-closing-actions">
            <button
              type="button"
              onClick={handleCopyEmail}
              className={`home-closing-btn home-closing-btn--teal ${
                copied ? 'is-copied' : ''
              }`}
              aria-label={`Copy email address ${email}`}
            >
              {copied ? (
                <span>✓ Copied</span>
              ) : (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>Copy Email</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleBackToTop}
              className="home-closing-btn home-closing-btn--ghost"
            >
              <span>Back to Top ↑</span>
            </button>
          </div>
        </div>

        {/* Hairline 1px Divider + Integrated Telemetry Bar */}
        <div className="home-closing-bar">
          <p className="home-closing-copyright">© 2026 Dibyansu Gouda</p>

          <nav className="home-closing-links" aria-label="Footer navigation links">
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="home-closing-link"
            >
              GitHub
            </a>
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="home-closing-link"
            >
              LinkedIn
            </a>
            <button
              type="button"
              onClick={() => handleViewJump('projects')}
              className="home-closing-link"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => handleViewJump('notes')}
              className="home-closing-link"
            >
              Notes
            </button>
            <button
              type="button"
              onClick={() => handleViewJump('contact')}
              className="home-closing-link"
            >
              Contact
            </button>
          </nav>

          <div className="home-closing-status" aria-live="polite">
            <span className="home-closing-status-dot" aria-hidden="true" />
            <span>IST {istHm} · All Systems Operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
