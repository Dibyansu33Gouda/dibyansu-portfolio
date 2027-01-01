'use client';

import { useState } from 'react';
import type { FieldNoteItem } from '@/types/portfolio';

interface NotesViewProps {
  notes: FieldNoteItem[];
  initialNoteSlug?: string | null;
  onTick: (freq?: number) => void;
}

export function NotesView({ notes, initialNoteSlug, onTick }: NotesViewProps) {
  const [selectedIdx, setSelectedIdx] = useState(() => {
    if (!initialNoteSlug) return 0;
    const idx = notes.findIndex((n) => n.slug === initialNoteSlug);
    return idx >= 0 ? idx : 0;
  });
  const current = notes[selectedIdx] ?? notes[0];

  return (
    <section className="view-panel" id="view-notes">
      <div className="section first">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Engineering Post-Mortems</div>
            <h2 className="sec-title">Field Notes &amp; /now</h2>
          </div>
          <span className="meta-pill" style={{ color: 'var(--green)', background: 'var(--green-soft)' }}>
            <span className="dot-live" />
            /now &middot; Sem 4 NIST
          </span>
        </div>

        <div className="notes-split">
          <div style={{ display: 'grid', gap: 12 }}>
            {notes.map((n, idx) => (
              <button
                key={n.slug}
                type="button"
                className={`note-btn${idx === selectedIdx ? ' active' : ''}`}
                onClick={() => {
                  onTick(560);
                  setSelectedIdx(idx);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--accent)', fontWeight: 600 }}>
                  <span>{n.tag}</span>
                  <span style={{ color: 'var(--muted)' }}>{n.readTime}</span>
                </div>
                <strong style={{ fontSize: 15.5 }}>{n.title}</strong>
                <span style={{ fontSize: 13, color: 'var(--fg-2)' }}>{n.teaser}</span>
              </button>
            ))}
          </div>

          {current && (
            <article className="card">
              <div className="eyebrow" style={{ margin: 0 }}>
                {current.tag} &middot; {current.readTime}
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 23, fontWeight: 700, marginTop: 8 }}>
                {current.title}
              </h3>
              <p style={{ fontSize: 14.5, color: 'var(--fg-2)', marginTop: 10 }}>{current.body}</p>
              <div className="code-box">{current.code}</div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
