'use client';

import { useState } from 'react';
import type { DsaCommitItem, DsaSnapshotDto } from '@/types/portfolio';

interface DsaViewProps {
  snapshot: DsaSnapshotDto;
  commits: DsaCommitItem[];
  bigODetails: readonly (readonly [string, string, string])[];
  onRefreshDsa: (data: { snapshot: DsaSnapshotDto; commits: DsaCommitItem[] }) => void;
  onOpenDsaDay: (
    date: string,
    items: Array<{ name: string; topic: string; url: string; complexity?: string }>,
  ) => void;
  onToast: (msg: string) => void;
  onTick: (freq?: number) => void;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function DsaView({
  snapshot,
  commits,
  bigODetails,
  onRefreshDsa,
  onOpenDsaDay,
  onToast,
  onTick,
}: DsaViewProps) {
  const [topicFilter, setTopicFilter] = useState('all');
  const [bigOIdx, setBigOIdx] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const byDate = new Map<string, DsaCommitItem[]>();
  for (const commit of commits) {
    const existing = byDate.get(commit.commitDate) ?? [];
    existing.push(commit);
    byDate.set(commit.commitDate, existing);
  }

  const filteredCommits = commits
    .filter((c) => topicFilter === 'all' || c.topic === topicFilter)
    .sort((a, b) => b.commitDate.localeCompare(a.commitDate));

  const activeBigO = bigODetails[bigOIdx] ?? bigODetails[0];
  const highlightCurve = activeBigO?.[2];

  const handleRefresh = async () => {
    onTick(600);
    setSyncing(true);
    try {
      const res = await fetch('/api/dsa', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as {
          source: string;
          data: { snapshot: DsaSnapshotDto; commits: DsaCommitItem[] };
        };
        if (json.data) {
          onRefreshDsa(json.data);
          onToast(`Synced DSA tracker (${json.source})`);
        }
      }
    } catch {
      onToast('Could not reach /api/dsa');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section className="view-panel" id="view-dsa">
      <div className="section first">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Striver A2Z Sheet · Python · DSA_practice_Dib</div>
            <h2 className="sec-title">DSA Progress &amp; 12-Month Grid</h2>
            <p className="sec-sub">
              Interactive solved commits feed, asymptotic complexity curves, and tap-to-inspect commit drawer.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="pill-btn" disabled={syncing} onClick={() => void handleRefresh()}>
              {syncing ? 'Syncing...' : 'Refresh /api/dsa'}
            </button>
            <a
              href={snapshot.profiles.solutions || 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib'}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-btn"
            >
              Open Repository &#8599;
            </a>
          </div>
        </div>

        <div className="bento-2" style={{ marginBottom: 18 }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <svg width="84" height="84" viewBox="0 0 84 84" style={{ flexShrink: 0 }}>
              <circle cx="42" cy="42" r="35" fill="none" stroke="var(--dsa-0)" strokeWidth="6" />
              <circle
                className="dsa-ring-circle"
                cx="42"
                cy="42"
                r="35"
                fill="none"
                stroke="var(--green)"
                strokeWidth="6"
                strokeDasharray="220"
                strokeDashoffset="70"
                strokeLinecap="round"
                transform="rotate(-90 42 42)"
              />
              <circle cx="42" cy="42" r="25" fill="none" stroke="var(--dsa-0)" strokeWidth="5.5" />
              <circle
                className="dsa-ring-circle"
                cx="42"
                cy="42"
                r="25"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="5.5"
                strokeDasharray="157"
                strokeDashoffset="76"
                strokeLinecap="round"
                transform="rotate(-90 42 42)"
              />
              <circle cx="42" cy="42" r="15" fill="none" stroke="var(--dsa-0)" strokeWidth="5" />
              <circle
                className="dsa-ring-circle"
                cx="42"
                cy="42"
                r="15"
                fill="none"
                stroke="var(--fg)"
                strokeWidth="5"
                strokeDasharray="94"
                strokeDashoffset="60"
                strokeLinecap="round"
                transform="rotate(-90 42 42)"
              />
            </svg>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              <div>
                <strong style={{ fontSize: 28 }}>{String(snapshot.solved).padStart(2, '0')}+</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Solved Logs</div>
              </div>
              <div>
                <strong style={{ fontSize: 28, color: 'var(--green)' }}>
                  {snapshot.currentStreak}d
                </strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Streak</div>
              </div>
              <div>
                <strong style={{ fontSize: 28 }}>{snapshot.longestStreak}d</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Best</div>
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center' }}>
            <div className="dsa-stages">
              <div className="dsa-stage-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600 }}>
                  <span>Arrays &amp; Sort</span>
                  <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>68%</span>
                </div>
                <div className="prof-track">
                  <div className="prof-fill" style={{ width: '68%' }} />
                </div>
              </div>
              <div className="dsa-stage-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600 }}>
                  <span>Binary Search</span>
                  <span style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)' }}>51%</span>
                </div>
                <div className="prof-track">
                  <div className="prof-fill grn" style={{ width: '51%' }} />
                </div>
              </div>
              <div className="dsa-stage-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600 }}>
                  <span>Linked Lists</span>
                  <span style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)' }}>44%</span>
                </div>
                <div className="prof-track">
                  <div className="prof-fill grn" style={{ width: '44%' }} />
                </div>
              </div>
              <div className="dsa-stage-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600 }}>
                  <span>Recursion &amp; Heaps</span>
                  <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>36%</span>
                </div>
                <div className="prof-track">
                  <div className="prof-fill" style={{ width: '36%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="chip-scroller">
          {[
            ['all', 'All Topics'],
            ['Arrays', 'Arrays & Sorting'],
            ['Binary Search', 'Binary Search'],
            ['Strings', 'Strings'],
            ['DP & Greedy', 'DP & Greedy'],
            ['Heaps', 'Heaps'],
            ['Linked List', 'Linked Lists'],
            ['Recursion', 'Recursion'],
          ].map(([t, label]) => (
            <button
              key={t}
              type="button"
              className={`chip-pill${topicFilter === t ? ' active' : ''}`}
              onClick={() => {
                onTick(560);
                setTopicFilter(t);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 12-Month 2026 Calendar Grid */}
        <div className="dsa-grid">
          {MONTHS.map((mn, m) => {
            const st = new Date(Date.UTC(2026, m, 1));
            const en = new Date(Date.UTC(2026, m + 1, 0));
            const bl = st.getUTCDay();
            let tot = 0;
            const dayCells: React.ReactNode[] = [];
            for (let b = 0; b < bl; b += 1) {
              dayCells.push(<span key={`b-${b}`} className="hm empty" />);
            }
            for (let d = 1; d <= en.getUTCDate(); d += 1) {
              const dateKey = `2026-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const dayItems = (byDate.get(dateKey) ?? []).filter(
                (x) => topicFilter === 'all' || x.topic === topicFilter,
              );
              const count = dayItems.length;
              tot += count;
              dayCells.push(
                <button
                  key={dateKey}
                  type="button"
                  className={`hm ${count ? `l${Math.min(4, count)}` : ''}`}
                  data-hit={count ? '1' : undefined}
                  title={`${dateKey}: ${count}`}
                  onClick={() => {
                    if (!count) return;
                    onTick(600);
                    onOpenDsaDay(dateKey, dayItems);
                  }}
                />,
              );
            }
            return (
              <div key={mn} className="month-card">
                <div className="month-head">
                  <span>{mn}</span>
                  <span>{tot}</span>
                </div>
                <div className="month-cells">{dayCells}</div>
              </div>
            );
          })}
        </div>

        <div className="bento-2" style={{ marginTop: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>Recent Synced Commits Feed</strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--green)' }}>
                {filteredCommits.length} Commit{filteredCommits.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="commit-feed">
              {filteredCommits.map((r) => (
                <a
                  key={r.sha}
                  className="commit-feed-row"
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {r.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                      {r.commitDate} &middot; {r.topic}
                    </div>
                  </div>
                  <span className="bigo-pill">{r.complexity || 'O(n)'}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>Big-O Complexity &amp; Python Idioms</strong>
              <span className="meta-pill">Interactive Curves</span>
            </div>
            <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 14, padding: '10px 12px' }}>
              <svg viewBox="0 0 420 120" style={{ width: '100%', height: 120, display: 'block' }}>
                <line x1="22" y1="100" x2="400" y2="100" stroke="var(--border-strong)" />
                <line x1="22" y1="12" x2="22" y2="100" stroke="var(--border-strong)" />
                <path
                  d="M 22 92 L 385 92"
                  fill="none"
                  stroke="var(--green)"
                  strokeWidth={highlightCurve === 'curveO1' ? '3.2' : '1.8'}
                  opacity={highlightCurve === 'curveO1' ? 1 : 0.28}
                  strokeLinecap="round"
                />
                <path
                  d="M 22 96 Q 115 62, 385 52"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={highlightCurve === 'curveOLogN' ? '3.2' : '1.8'}
                  opacity={highlightCurve === 'curveOLogN' ? 1 : 0.28}
                  strokeLinecap="round"
                />
                <path
                  d="M 22 98 L 385 26"
                  fill="none"
                  stroke="var(--fg-2)"
                  strokeWidth={highlightCurve === 'curveON' ? '3.2' : '1.8'}
                  opacity={highlightCurve === 'curveON' ? 1 : 0.28}
                  strokeLinecap="round"
                />
                <path
                  d="M 22 98 Q 190 66, 305 14"
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth={highlightCurve === 'curveONLogN' ? '3.2' : '1.8'}
                  opacity={highlightCurve === 'curveONLogN' ? 1 : 0.28}
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                />
                <text x="342" y="86" fill="var(--green)" fontSize="10" fontFamily="monospace" fontWeight="700">
                  O(1)
                </text>
                <text x="336" y="45" fill="var(--accent)" fontSize="10" fontFamily="monospace" fontWeight="700">
                  O(log n)
                </text>
                <text x="356" y="21" fill="var(--fg-2)" fontSize="10" fontFamily="monospace" fontWeight="700">
                  O(n)
                </text>
                <text x="242" y="16" fill="var(--muted)" fontSize="10" fontFamily="monospace" fontWeight="700">
                  O(n log n)
                </text>
              </svg>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                'Binary Search Mid · O(log n)',
                'Monotonic Stack · O(n)',
                'Min-Heap · heapq · O(log k)',
                'Dict Lookup · O(1)',
              ].map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  className={`chip-pill${bigOIdx === idx ? ' active' : ''}`}
                  onClick={() => {
                    onTick(560);
                    setBigOIdx(idx);
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="beam-readout">
              <span>{activeBigO?.[0]}</span>
              <span style={{ color: 'var(--accent)' }}>{activeBigO?.[1]}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
