'use client';

import { useState } from 'react';
import { normalizeAssetUrl } from '@/lib/ui-helpers';
import type { QuickLookTarget, ViewId } from '@/types/portfolio';

export interface ToastMessage {
  id: number;
  text: string;
}

export interface SheetState {
  open: boolean;
  title: string;
  subtitle?: string;
  mode: 'mobile' | 'mobile-sub' | 'dsa';
  dsaItems?: Array<{ name: string; topic: string; url: string; complexity?: string }>;
}

export interface ContextMenuState {
  open: boolean;
  x: number;
  y: number;
  label: string;
  onOpen: () => void;
}

interface OverlaysProps {
  sheet: SheetState;
  onCloseSheet: () => void;
  onSetSheetMode: (mode: 'mobile' | 'mobile-sub') => void;
  ctxMenu: ContextMenuState;
  onCloseCtx: () => void;
  quickLook: QuickLookTarget | null;
  onCloseQuickLook: () => void;
  toasts: ToastMessage[];
  onNavigate: (view: ViewId) => void;
  onOpenAi: (preset?: string) => void;
  onCopy: (text: string, msg: string) => void;
  email: string;
  githubUrl: string;
}

export function Overlays({
  sheet,
  onCloseSheet,
  onSetSheetMode,
  ctxMenu,
  onCloseCtx,
  quickLook,
  onCloseQuickLook,
  toasts,
  onNavigate,
  onOpenAi,
  onCopy,
  email,
  githubUrl,
}: OverlaysProps) {
  const [showPdfEmbed, setShowPdfEmbed] = useState(false);

  const isPdf = Boolean(quickLook?.href.toLowerCase().endsWith('.pdf'));

  return (
    <>
      {/* #07 Bottom Sheet */}
      <div
        className={`sheet-bg${sheet.open ? ' open' : ''}`}
        id="sheetBg"
        onClick={(e) => {
          if ((e.target as HTMLElement).id === 'sheetBg') onCloseSheet();
        }}
      >
        <div className="sheet-box" role="dialog" aria-modal="true">
          <div className="sheet-handle" />
          {sheet.mode === 'mobile' && (
            <div>
              <strong style={{ fontSize: 16, display: 'block', marginBottom: 10 }}>Navigation</strong>
              <div style={{ display: 'grid', gap: 4 }}>
                {(
                  ['home', 'projects', 'certifications', 'skills', 'dsa', 'notes', 'contact'] as ViewId[]
                ).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className="sp-row"
                    onClick={() => {
                      onNavigate(r);
                      onCloseSheet();
                    }}
                  >
                    <span style={{ textTransform: 'capitalize' }}>{r}</span>
                    <span>&rarr;</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="sp-row"
                  onClick={() => onSetSheetMode('mobile-sub')}
                >
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Quick Actions &amp; AI</span>
                  <span>&rsaquo;</span>
                </button>
              </div>
            </div>
          )}

          {sheet.mode === 'mobile-sub' && (
            <div>
              <button
                type="button"
                className="sp-row"
                onClick={() => onSetSheetMode('mobile')}
                style={{ color: 'var(--accent)', fontWeight: 600, marginBottom: 6 }}
              >
                <span>&lsaquo; Back</span>
              </button>
              <button
                type="button"
                className="sp-row"
                onClick={() => {
                  onCloseSheet();
                  onOpenAi();
                }}
              >
                <span>Ask AI Copilot</span>
                <span>&#10022;</span>
              </button>
              <button
                type="button"
                className="sp-row"
                onClick={() => {
                  onCloseSheet();
                  onCopy(email, 'Email copied');
                }}
              >
                <span>Copy Email</span>
                <span>&#10697;</span>
              </button>
              <button
                type="button"
                className="sp-row"
                onClick={() => {
                  onCloseSheet();
                  window.open(githubUrl, '_blank', 'noopener,noreferrer');
                }}
              >
                <span>GitHub Profile</span>
                <span>&#8599;</span>
              </button>
            </div>
          )}

          {sheet.mode === 'dsa' && (
            <div>
              <strong style={{ fontSize: 17 }}>{sheet.title}</strong>
              {sheet.subtitle && (
                <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 14 }}>{sheet.subtitle}</p>
              )}
              <div style={{ display: 'grid', gap: 10 }}>
                {(sheet.dsaItems ?? []).map((item) => (
                  <a
                    key={item.url + item.name}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>
                      <strong>{item.name}</strong>
                      <br />
                      <small style={{ color: 'var(--muted)' }}>
                        {item.topic}
                        {item.complexity ? ` · ${item.complexity}` : ''}
                      </small>
                    </span>
                    <span>GitHub &#8599;</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* #09 Context Menu */}
      {ctxMenu.open && (
        <div
          className="ctx-menu open"
          role="menu"
          style={{ left: `${ctxMenu.x}px`, top: `${ctxMenu.y}px` }}
        >
          <button
            type="button"
            className="ctx-item"
            onClick={() => {
              onCloseCtx();
              ctxMenu.onOpen();
            }}
          >
            <span>Open</span>
            <span>&#8599;</span>
          </button>
          <button
            type="button"
            className="ctx-item"
            onClick={() => {
              onCloseCtx();
              onOpenAi(`Tell me about ${ctxMenu.label}`);
            }}
          >
            <span>Ask AI Copilot</span>
            <span>&#10022;</span>
          </button>
          <button
            type="button"
            className="ctx-item"
            onClick={() => {
              onCloseCtx();
              onCopy(window.location.href, 'Link copied');
            }}
          >
            <span>Copy Link</span>
            <span>&#10697;</span>
          </button>
        </div>
      )}

      {/* Certificate QuickLook Modal */}
      {quickLook && (
        <div
          className="modal-bg open"
          id="qlModal"
          style={{ alignItems: 'center' }}
          onClick={(e) => {
            if ((e.target as HTMLElement).id === 'qlModal') {
              setShowPdfEmbed(false);
              onCloseQuickLook();
            }
          }}
        >
          <div className="ql-box" role="dialog" aria-modal="true">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong style={{ fontSize: 16 }}>{quickLook.title}</strong>
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{quickLook.desc}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {isPdf && (
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setShowPdfEmbed((v) => !v)}
                  >
                    {showPdfEmbed ? 'Preview Image' : 'Embed PDF'}
                  </button>
                )}
                <a
                  className="pill-btn"
                  href={normalizeAssetUrl(quickLook.href)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Original &#8599;
                </a>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    setShowPdfEmbed(false);
                    onCloseQuickLook();
                  }}
                >
                  Close
                </button>
              </div>
            </div>

            {isPdf && showPdfEmbed ? (
              <iframe
                src={normalizeAssetUrl(quickLook.href)}
                title={quickLook.title}
                style={{
                  width: '100%',
                  height: 440,
                  border: 0,
                  borderRadius: 14,
                  background: 'var(--surface-2)',
                }}
              />
            ) : (
              <img
                src={normalizeAssetUrl(quickLook.thumb)}
                alt={quickLook.title}
                style={{
                  width: '100%',
                  maxHeight: 440,
                  objectFit: 'contain',
                  borderRadius: 14,
                  background: 'var(--surface-2)',
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {!t.text.startsWith('✓') && <span style={{ color: 'var(--green)' }}>&#9679;</span>}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </>
  );
}
