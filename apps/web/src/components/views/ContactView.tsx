'use client';

import { useEffect, useState } from 'react';

interface ContactViewProps {
  email: string;
  githubUrl: string;
  mailPresets: Record<string, readonly [string, string]>;
  faqs: readonly { q: string; a: string }[];
  onOpenAi: (preset?: string) => void;
  onCopy: (text: string, msg: string) => void;
  onToast: (msg: string) => void;
  onTick: (freq?: number) => void;
}

export function ContactView({
  email,
  githubUrl,
  mailPresets,
  faqs,
  onOpenAi,
  onCopy,
  onToast,
  onTick,
}: ContactViewProps) {
  const [istText, setIstText] = useState('Berhampur IST (UTC+5:30)');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [radialOpen, setRadialOpen] = useState(false);

  const [intent, setIntent] = useState<'intern' | 'collab' | 'project'>('intern');
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState(
    mailPresets.intern?.[0] ?? 'Applied AI / SWE Internship Inquiry',
  );
  const [message, setMessage] = useState(
    mailPresets.intern?.[1] ??
      'Hi Dibyansu — we reviewed CareerCompass AI and your GitHub streak and would love to discuss an engineering internship opportunity.',
  );
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{
    ref: string;
    status: string;
    emailDelivered: boolean;
    persisted: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    function syncClock() {
      try {
        const t = new Date().toLocaleTimeString('en-GB', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
        });
        setIstText(`Berhampur IST ${t} (UTC+5:30)`);
      } catch {
        // ignore clock formatting issues
      }
    }
    syncClock();
    const id = window.setInterval(syncClock, 20000);
    return () => window.clearInterval(id);
  }, []);

  const applyPreset = (key: 'intern' | 'collab' | 'project') => {
    onTick(560);
    setIntent(key);
    const pair = mailPresets[key];
    if (pair) {
      setSubject(pair[0]);
      setMessage(pair[1]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: senderEmail,
          inquiryType: intent,
          subject,
          message,
          website: websiteHoneypot,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          json?.issues?.[0]?.message || json?.error || `Submission error (${res.status})`;
        setErrorMsg(msg);
        onToast(msg);
        return;
      }

      onTick(640);
      const ref = json?.id ? `#DG-${json.id}` : `#DG-${String(Date.now()).slice(-4)}`;
      setReceipt({
        ref,
        status: json?.status ?? 'stored',
        emailDelivered: Boolean(json?.emailDelivered),
        persisted: Boolean(json?.persisted),
      });
      onToast(
        json?.emailDelivered
          ? 'Email dispatched via Resend & stored cleanly'
          : 'Inquiry verified & logged cleanly',
      );
      setName('');
      setSenderEmail('');
    } catch {
      setErrorMsg('Network error dispatching contact message.');
      onToast('Network error dispatching contact message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="view-panel" id="view-contact">
      <div className="section first" style={{ paddingTop: 12 }}>
        <div className="sec-head" style={{ marginBottom: 14 }}>
          <div>
            <div className="eyebrow">Direct Mail &amp; Dispatch Console</div>
            <h2 className="sec-title">Let&rsquo;s build something together.</h2>
            <p className="sec-sub">
              Open to applied AI engineering and full-stack software internships &middot; direct
              channels &amp; Resend-backed dispatch form.
            </p>
          </div>
          <button
            type="button"
            className="pill-btn"
            onClick={() => onOpenAi('Summarize Dibyansu readiness for internships')}
          >
            Ask AI Copilot About Me &rarr;
          </button>
        </div>

        <div className="sla-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              className="meta-pill"
              style={{
                color: 'var(--green)',
                background: 'var(--green-soft)',
                borderColor: 'transparent',
              }}
            >
              <span className="dot-live" />
              Online Now
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, fontWeight: 600 }}>
              {istText}
            </span>
            <span style={{ color: 'var(--muted)' }}>&middot;</span>
            <span style={{ color: 'var(--fg-2)' }}>Async Overlap: EU Mornings &amp; US Early Morning</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="meta-pill">Reply SLA &lt; 24h</span>
            <a href={`mailto:${email}`} className="pill-btn" style={{ height: 28, fontSize: 11.5 }}>
              Open Mail App &#8599;
            </a>
          </div>
        </div>

        <div className="bento-2">
          <div
            className="card"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, padding: '18px 20px' }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <strong style={{ fontSize: 16 }}>Direct Channels</strong>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>B.Tech CSE · Sem 4 · NIST</span>
              </div>
              <div style={{ display: 'grid', gap: 9, fontSize: 14 }}>
                <div className="workflow-row">
                  <span style={{ color: 'var(--muted)' }}>Email</span>
                  <button
                    type="button"
                    onClick={() => onCopy(email, 'Email copied to clipboard')}
                    style={{ background: 'none', border: 0, cursor: 'pointer', fontWeight: 600, color: 'var(--accent)' }}
                  >
                    {email} &rsaquo;
                  </button>
                </div>
                <div className="workflow-row">
                  <span style={{ color: 'var(--muted)' }}>GitHub</span>
                  <a href={githubUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
                    @Dibyansu33Gouda &#8599;
                  </a>
                </div>
                <div className="workflow-row">
                  <span style={{ color: 'var(--muted)' }}>LinkedIn</span>
                  <a
                    href="https://linkedin.com/in/dibyansu-gouda"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontWeight: 600 }}
                  >
                    in/dibyansu-gouda &#8599;
                  </a>
                </div>
              </div>

              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                  margin: '16px 0 8px',
                }}
              >
                Collaboration Scope &amp; FAQ
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                <span className="meta-pill">AI &amp; FastAPI Systems</span>
                <span className="meta-pill">Full-Stack Next.js 16</span>
                <span className="meta-pill">Python &amp; Pandas Pipelines</span>
              </div>
              <div style={{ display: 'grid', gap: 7 }}>
                {faqs.map((faq, idx) => {
                  const open = openFaqIdx === idx;
                  return (
                    <div key={faq.q} className={`faq-item${open ? ' open' : ''}`}>
                      <button
                        type="button"
                        className="faq-btn"
                        onClick={() => setOpenFaqIdx(open ? null : idx)}
                      >
                        <span>{faq.q}</span>
                        <span>&rsaquo;</span>
                      </button>
                      {open && <div className="faq-ans">{faq.a}</div>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 4 }}>
              <div className={`radial-wrap${radialOpen ? ' open' : ''}`}>
                <button
                  type="button"
                  className="radial-trigger"
                  aria-label="Quick actions"
                  onClick={() => {
                    onTick(620);
                    setRadialOpen((v) => !v);
                  }}
                >
                  +
                </button>
                <button
                  type="button"
                  className="radial-orb"
                  title="Copy Email"
                  onClick={() => onCopy(email, 'Email copied')}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="radial-orb"
                  title="GitHub"
                  onClick={() => window.open(githubUrl, '_blank', 'noopener,noreferrer')}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <circle cx="18" cy="18" r="3" />
                    <circle cx="6" cy="6" r="3" />
                    <path d="M6 9v12M13 6h3a2 2 0 0 1 2 2v7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="radial-orb"
                  title="Ask AI"
                  onClick={() => onOpenAi()}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                  </svg>
                </button>
              </div>
              <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                Radial Quick Actions (+ to fan)
              </span>
            </div>
          </div>

          <form
            className="card"
            id="contactForm"
            onSubmit={(e) => void handleSubmit(e)}
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, padding: '18px 20px' }}
          >
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ fontSize: 16 }}>Compose Mail · Intent Presets</strong>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--muted)' }}>
                  {message.length} chars
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(
                  [
                    ['intern', 'Internship Role'],
                    ['collab', 'AI Collaboration'],
                    ['project', 'Project Question'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`chip-pill${intent === k ? ' active' : ''}`}
                    onClick={() => applyPreset(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="form-row-2">
                <input
                  className="input"
                  id="cfName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name or team"
                  required
                  minLength={2}
                />
                <input
                  className="input"
                  id="cfEmail"
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </div>
              <input
                className="input"
                id="cfSubject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                required
                minLength={3}
              />
              <textarea
                className="textarea"
                id="cfBody"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell me about the role, team, or AI system..."
                required
                minLength={10}
              />
              {/* Invisible anti-spam honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
              />
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Send Message →'}
                </button>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() =>
                    onCopy(`${subject || 'Hello'} — ${message || ''}`, 'Draft copied to clipboard')
                  }
                >
                  Copy Draft
                </button>
              </div>

              {errorMsg && (
                <div
                  style={{
                    padding: '10px 13px',
                    borderRadius: 12,
                    background: 'rgba(225, 29, 72, 0.12)',
                    color: '#e11d48',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {errorMsg}
                </div>
              )}

              {receipt && (
                <div className="mail-receipt">
                  <span>
                    &#9679; Dispatched ({receipt.ref}) &middot; Status: {receipt.status} (
                    {receipt.emailDelivered ? 'Resend sent' : 'API logged'})
                  </span>
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ height: 24, fontSize: 11 }}
                    onClick={() => setReceipt(null)}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
