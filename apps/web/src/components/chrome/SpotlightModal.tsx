'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatApiResult, ViewId } from '@/types/portfolio';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: Omit<ChatApiResult, 'answer'>;
  error?: boolean;
}

interface SpotlightModalProps {
  open: boolean;
  initialMode: 'search' | 'ai';
  presetPrompt: string;
  onClose: () => void;
  onNavigate: (view: ViewId, caseSlug?: string) => void;
  onToggleTheme: () => void;
  onTick: (freq?: number) => void;
}

export function SpotlightModal({
  open,
  initialMode,
  presetPrompt,
  onClose,
  onNavigate,
  onToggleTheme,
  onTick,
}: SpotlightModalProps) {
  const [pane, setPane] = useState<'search' | 'ai'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiInput, setAiInput] = useState('');
  const [sending, setSending] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Portfolio AI Copilot — Ask about CareerCompass AI, FIFA 2026 EDA, field notes, or Striver A2Z DSA progress. Powered by Hybrid RAG + Groq/Gemini.',
    },
  ]);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const aiInputRef = useRef<HTMLInputElement | null>(null);
  const sentPresetRef = useRef('');

  const sendAiQuery = async (overrideText?: string) => {
    const query = (overrideText ?? aiInput).trim();
    if (!query || sending) return;

    onTick(560);
    setAiInput('');
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text: query };
    setTurns((prev) => [...prev, userTurn]);
    setSending(true);

    try {
      const history = turns
        .filter((t) => t.id !== 'welcome' && !t.error)
        .slice(-6)
        .map((t) => ({ role: t.role, content: t.text }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, history, sessionId: 'web-spotlight' }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.error || `Request failed (${res.status})`;
        setTurns((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'assistant', text: msg, error: true },
        ]);
        return;
      }

      const data = json as ChatApiResult;
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.answer,
          meta: {
            provider: data.provider,
            model: data.model,
            rag_mode: data.rag_mode,
            citations: data.citations ?? [],
            redirect_target: data.redirect_target ?? null,
            failover_used: data.failover_used,
            latency_ms: data.latency_ms,
          },
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Network error reaching the AI Copilot endpoint.',
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!open) {
      sentPresetRef.current = '';
      return;
    }
    setPane(initialMode);
    setSearchQuery('');
    const timer = window.setTimeout(() => {
      if (initialMode === 'search') searchInputRef.current?.focus();
      else aiInputRef.current?.focus();
    }, 30);

    if (initialMode === 'ai' && presetPrompt && sentPresetRef.current !== presetPrompt) {
      sentPresetRef.current = presetPrompt;
      void sendAiQuery(presetPrompt);
    }
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode, presetPrompt]);

  if (!open) return null;

  const commands = [
    {
      label: 'Ask AI Copilot anything...',
      hint: 'Hybrid RAG · Groq/Gemini',
      run: () => {
        setPane('ai');
        window.setTimeout(() => aiInputRef.current?.focus(), 20);
      },
    },
    {
      label: 'Home — Kinetic Hero & 3D',
      hint: '/',
      run: () => {
        onClose();
        onNavigate('home');
      },
    },
    {
      label: 'Projects & CareerCompass Sandbox',
      hint: '/projects',
      run: () => {
        onClose();
        onNavigate('projects');
      },
    },
    {
      label: 'Case Study: CareerCompass AI',
      hint: 'FastAPI + Llama 3.3',
      run: () => {
        onClose();
        onNavigate('projects', 'career-compass-ai');
      },
    },
    {
      label: 'Case Study: Authentix',
      hint: 'Flutter + Deepfake AI',
      run: () => {
        onClose();
        onNavigate('projects', 'authentix');
      },
    },
    {
      label: 'Case Study: GatePass',
      hint: 'FastAPI + MySQL 8.0 DBMS',
      run: () => {
        onClose();
        onNavigate('projects', 'gate-pass');
      },
    },
    {
      label: 'Certifications & QuickLook',
      hint: '/certifications',
      run: () => {
        onClose();
        onNavigate('certifications');
      },
    },
    {
      label: 'Skills & GitHub Streak',
      hint: '/skills',
      run: () => {
        onClose();
        onNavigate('skills');
      },
    },
    {
      label: 'DSA 12-Month Consistency',
      hint: '/dsa',
      run: () => {
        onClose();
        onNavigate('dsa');
      },
    },
    {
      label: 'Field Notes & /now',
      hint: '/notes',
      run: () => {
        onClose();
        onNavigate('notes');
      },
    },
    {
      label: 'Contact & Direct Mail',
      hint: '/contact',
      run: () => {
        onClose();
        onNavigate('contact');
      },
    },
    {
      label: 'Toggle Light / Dark Theme',
      hint: 'Appearance',
      run: () => {
        onToggleTheme();
        onClose();
      },
    },
  ];

  const qLower = searchQuery.trim().toLowerCase();
  const filtered = commands.filter(
    (c) => c.label.toLowerCase().includes(qLower) || c.hint.toLowerCase().includes(qLower),
  );

  const handleCitationJump = (sourceType: string, sourceSlug: string) => {
    onClose();
    if (sourceType === 'project') onNavigate('projects', sourceSlug);
    else if (sourceType === 'certification') onNavigate('certifications');
    else if (sourceType === 'skill') onNavigate('skills');
    else if (sourceType === 'note') onNavigate('notes');
    else if (sourceType === 'dsa') onNavigate('dsa');
    else onNavigate('home');
  };

  const handleRedirectJump = (target: string) => {
    onClose();
    const viewRoutes: ViewId[] = [
      'home',
      'projects',
      'certifications',
      'skills',
      'dsa',
      'notes',
      'contact',
    ];
    if (target === 'mail') onNavigate('contact');
    else if (viewRoutes.includes(target as ViewId)) onNavigate(target as ViewId);
    else onNavigate('projects', target);
  };

  return (
    <div
      className="modal-bg open"
      id="spotModal"
      onClick={(e) => {
        if ((e.target as HTMLElement).id === 'spotModal') onClose();
      }}
    >
      <div className="spot-box" role="dialog" aria-modal="true" aria-label="Spotlight search and AI copilot">
        <div className="spot-top">
          <svg width="16" height="16" fill="none" stroke="var(--accent)" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={searchInputRef}
            id="spotInput"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (pane === 'ai') setPane('search');
            }}
            placeholder="Search routes, projects, notes, or press Ask AI..."
          />
          <button
            type="button"
            className="pill-btn"
            style={{ height: 26, fontSize: 11 }}
            onClick={onClose}
          >
            Esc
          </button>
        </div>

        <div className="drill-stage">
          {pane === 'search' ? (
            <div className="drill-pane">
              {filtered.map((item) => (
                <button key={item.label} type="button" className="sp-row" onClick={item.run}>
                  <span>{item.label}</span>
                  <small>{item.hint}</small>
                </button>
              ))}
            </div>
          ) : (
            <div className="drill-pane">
              <button
                type="button"
                className="sp-row"
                onClick={() => setPane('search')}
                style={{ color: 'var(--accent)', fontWeight: 600, marginBottom: 6 }}
              >
                <span>&lsaquo; Back to Search</span>
                <small>⌘K</small>
              </button>

              <div style={{ display: 'grid', gap: 10, padding: '4px 4px 12px', fontSize: 13.5 }}>
                {turns.map((turn) => (
                  <div
                    key={turn.id}
                    style={{
                      background:
                        turn.role === 'user'
                          ? 'var(--accent)'
                          : turn.error
                            ? 'rgba(225, 29, 72, 0.14)'
                            : 'var(--surface-2)',
                      color: turn.role === 'user' ? '#fff' : 'var(--fg)',
                      padding: '10px 12px',
                      borderRadius: 12,
                      justifySelf: turn.role === 'user' ? 'end' : 'stretch',
                      maxWidth: turn.role === 'user' ? '85%' : '100%',
                      border: turn.role === 'assistant' ? '1px solid var(--border)' : undefined,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    <div>{turn.text}</div>

                    {turn.meta && (
                      <div style={{ marginTop: 9, display: 'grid', gap: 7 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11, color: 'var(--muted)' }}>
                          <span className="chip-pill" style={{ height: 22, fontSize: 10.5, padding: '0 8px' }}>
                            {turn.meta.provider} &middot; {turn.meta.model}
                          </span>
                          <span className="chip-pill" style={{ height: 22, fontSize: 10.5, padding: '0 8px' }}>
                            {turn.meta.rag_mode}
                          </span>
                          {turn.meta.latency_ms !== undefined && (
                            <span className="chip-pill" style={{ height: 22, fontSize: 10.5, padding: '0 8px' }}>
                              {turn.meta.latency_ms}ms
                            </span>
                          )}
                        </div>

                        {turn.meta.citations.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {turn.meta.citations.map((cit) => (
                              <button
                                key={cit.chunk_key}
                                type="button"
                                className="chip-pill"
                                style={{ height: 24, fontSize: 11, padding: '0 9px' }}
                                onClick={() => handleCitationJump(cit.source_type, cit.source_slug)}
                              >
                                {cit.title} &rarr;
                              </button>
                            ))}
                          </div>
                        )}

                        {turn.meta.redirect_target && (
                          <div>
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ height: 28, fontSize: 11.5 }}
                              onClick={() => handleRedirectJump(turn.meta!.redirect_target!)}
                            >
                              Open {turn.meta.redirect_target} &rarr;
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {sending && (
                  <div
                    style={{
                      background: 'var(--surface-2)',
                      padding: '9px 12px',
                      borderRadius: 12,
                      color: 'var(--muted)',
                      fontSize: 12.5,
                    }}
                  >
                    Retrieving portfolio context &amp; querying AI provider...
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <input
                  ref={aiInputRef}
                  className="input"
                  id="aiPrompt"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void sendAiQuery();
                    }
                  }}
                  style={{ height: 38, fontSize: 13.5 }}
                  placeholder="Ask anything about Dibyansu's systems..."
                />
                <button
                  type="button"
                  className="btn-primary"
                  disabled={sending}
                  style={{ height: 38, padding: '0 16px', fontSize: 13 }}
                  onClick={() => void sendAiQuery()}
                >
                  {sending ? '...' : 'Ask'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
