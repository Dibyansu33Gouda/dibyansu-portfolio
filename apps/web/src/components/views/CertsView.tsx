'use client';

import { useState } from 'react';
import { normalizeAssetUrl } from '@/lib/ui-helpers';
import type { CertificationItem, QuickLookTarget } from '@/types/portfolio';

interface CertsViewProps {
  certifications: CertificationItem[];
  onQuickLook: (target: QuickLookTarget) => void;
  onTick: (freq?: number) => void;
}

export function CertsView({ certifications, onQuickLook, onTick }: CertsViewProps) {
  const [cat, setCat] = useState<'all' | 'ai' | 'python' | 'js' | 'hackathon'>('all');
  const [page, setPage] = useState(0);

  const filtered = certifications.filter((c) => cat === 'all' || c.cat === cat);
  const maxPage = Math.max(0, Math.ceil(filtered.length / 3) - 1);
  const safePage = page > maxPage ? 0 : page;
  const visible = filtered.slice(safePage * 3, safePage * 3 + 3);

  return (
    <section className="view-panel" id="view-certifications">
      <div className="section first">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Verified Credentials</div>
            <h2 className="sec-title">Certifications &amp; Hackathons</h2>
            <p className="sec-sub">
              Real certificate previews with QuickLook PDF modal and elastic Worm Pagination.
            </p>
          </div>
          <div className="chip-scroller" style={{ margin: 0 }}>
            {(
              [
                ['all', `All (${certifications.length})`],
                ['ai', 'AI & Agents'],
                ['python', 'Python & Data'],
                ['js', 'JavaScript'],
                ['hackathon', 'Hackathons'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`chip-pill${cat === k ? ' active' : ''}`}
                onClick={() => {
                  onTick(560);
                  setCat(k);
                  setPage(0);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="card cert-split" style={{ marginBottom: 18 }}>
          <div>
            <span className="meta-pill" style={{ marginBottom: 10 }}>
              Google &times; Coding Ninjas · Flagship
            </span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700 }}>
              VIBE2SHIP &middot; Google Vibe Coding Hackathon
            </h3>
            <p style={{ fontSize: 14, color: 'var(--fg-2)', margin: '6px 0 14px' }}>
              Built and shipped CareerCompass AI under hackathon constraints using Next.js, FastAPI
              Pydantic V2, and Groq Llama 3.3.
            </p>
            <button
              type="button"
              className="btn-primary"
              style={{ height: 38, fontSize: 13 }}
              onClick={() =>
                onQuickLook({
                  title: 'VIBE2SHIP Hackathon',
                  desc: 'Google × Coding Ninjas Hackathon',
                  thumb: '/assets/certs/thumbs/vibe2ship-hackathon.png',
                  href: '/assets/certs/vibe2ship-hackathon.pdf',
                })
              }
            >
              QuickLook Certificate &rarr;
            </button>
          </div>
          <div
            className="cert-thumb"
            style={{ margin: 0, height: 176, cursor: 'pointer' }}
            onClick={() =>
              onQuickLook({
                title: 'VIBE2SHIP Hackathon',
                desc: 'Google × Coding Ninjas Hackathon',
                thumb: '/assets/certs/thumbs/vibe2ship-hackathon.png',
                href: '/assets/certs/vibe2ship-hackathon.pdf',
              })
            }
          >
            <img src="/assets/certs/thumbs/vibe2ship-hackathon.png" alt="VIBE2SHIP Certificate" />
          </div>
        </div>

        <div className="bento-3">
          {visible.map((c) => (
            <div
              key={c.slug}
              className="card"
              style={{ cursor: 'pointer' }}
              data-ctx="cert"
              data-name={c.name}
              onClick={() =>
                onQuickLook({
                  title: c.name,
                  desc: c.description,
                  thumb: normalizeAssetUrl(c.thumbPath),
                  href: normalizeAssetUrl(c.blobUrl || c.assetPath),
                })
              }
            >
              <div className="cert-thumb">
                <img src={normalizeAssetUrl(c.thumbPath)} alt={c.name} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 15 }}>{c.name}</strong>
                <span className="chip-pill" style={{ height: 22, fontSize: 11, padding: '0 9px' }}>
                  {c.issuer}
                </span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{c.description}</p>
            </div>
          ))}
        </div>

        {maxPage > 0 && (
          <div className="worm-pager">
            {Array.from({ length: maxPage + 1 }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Certifications page ${i + 1}`}
                className={`worm-dot${safePage === i ? ' active' : ''}`}
                onClick={() => {
                  onTick(560);
                  setPage(i);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
