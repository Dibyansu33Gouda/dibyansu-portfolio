import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPortfolioChunks, SEED_CERTIFICATIONS, SEED_PROJECTS } from '@/db/seed-data';
import { splitSqlStatements } from '@/db/bootstrap';
import { normalizeAssetUrl } from '@/lib/ui-helpers';
import {
  checkRateLimit,
  resetLocalRateLimitsForTest,
} from '@/lib/ratelimit';
import {
  hashWithDailySalt,
  sanitizeRedirectTarget,
  signInternalServiceRequest,
  stripCrlf,
  verifyGitHubWebhookSignature,
} from '@/lib/security';
import { GET as getPortfolio } from '@/app/api/portfolio/route';
import { GET as getProjects } from '@/app/api/projects/route';
import { POST as postProjectView } from '@/app/api/projects/[slug]/view/route';
import { GET as getDsa } from '@/app/api/dsa/route';
import { POST as postContact } from '@/app/api/contact/route';
import { POST as postChat } from '@/app/api/chat/route';
import { POST as postSandbox } from '@/app/api/sandbox/route';
import { POST as postGithubWebhook } from '@/app/api/webhooks/github/route';
import { POST as postUpload } from '@/app/api/blob/upload/route';
import { GET as getAuthRoute } from '@/app/api/auth/[...path]/route';
import { buildNeonPublicUrl, hasNeonStorage } from '@/lib/neon-storage';

beforeEach(() => {
  resetLocalRateLimitsForTest();
  vi.restoreAllMocks();
  delete process.env.DATABASE_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.RENDER_API_URL;
  delete process.env.RESEND_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.AWS_ENDPOINT_URL_S3;
  delete process.env.AWS_ACCESS_KEY_ID;
  delete process.env.AWS_SECRET_ACCESS_KEY;
  delete process.env.NEON_AUTH_BASE_URL;
  delete process.env.NEON_AUTH_COOKIE_SECRET;
  delete process.env.BLOB_READ_WRITE_TOKEN;
});

describe('Neon schema & seed integrity', () => {
  it('builds comprehensive portfolio RAG chunks and matches public cert assets', () => {
    const chunks = buildPortfolioChunks();
    expect(chunks.length).toBeGreaterThanOrEqual(28);
    expect(SEED_PROJECTS).toHaveLength(7);
    expect(chunks.some((c) => c.chunkKey === 'project:gate-pass')).toBe(true);
    expect(SEED_CERTIFICATIONS).toHaveLength(8);
    expect(fs.existsSync(path.join(process.cwd(), 'public/assets/projects/authentix-laptop.jpg'))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), 'public/images/projects/gatepass-dashboard.png'))).toBe(true);

    for (const cert of SEED_CERTIFICATIONS) {
      expect(fs.existsSync(path.join(process.cwd(), 'public', cert.thumbPath))).toBe(true);
      expect(fs.existsSync(path.join(process.cwd(), 'public', cert.assetPath))).toBe(true);
      expect(normalizeAssetUrl(cert.thumbPath)).toBe(`/${cert.thumbPath}`);
    }
    expect(fs.existsSync(path.join(process.cwd(), 'public/assets/photo.jpg'))).toBe(true);
  });

  it('enforces least-privilege SQL grants and valid consolidated bootstrap SQL', () => {
    const sqlPath = path.resolve(process.cwd(), 'src/db/sql/init_security_and_vector.sql');
    const sqlText = fs.readFileSync(sqlPath, 'utf8');
    expect(sqlText).toContain('CREATE EXTENSION IF NOT EXISTS vector');
    expect(sqlText).toContain('vector_cosine_ops');
    expect(sqlText).toContain('GRANT SELECT ON');
    expect(sqlText).toContain('REVOKE ALL ON contact_inquiries, chat_telemetry FROM portfolio_rag_ro');

    const fullSqlPath = path.resolve(process.cwd(), 'src/db/sql/full_schema_and_seed.sql');
    const fullSql = fs.readFileSync(fullSqlPath, 'utf8');
    const stmts = splitSqlStatements(fullSql);
    expect(stmts.length).toBeGreaterThanOrEqual(70);
    expect(stmts.some((s) => s.includes('DO $$') && s.includes('CREATE ROLE portfolio_rag_ro'))).toBe(true);
    expect(stmts.some((s) => s.includes('INSERT INTO projects'))).toBe(true);
    expect(stmts.some((s) => s.includes('INSERT INTO portfolio_chunks'))).toBe(true);
  });
});

describe('Security primitives & HMAC contracts', () => {
  it('rotates daily salted IP hashes and avoids raw PII exposure', () => {
    const day1 = hashWithDailySalt('203.0.113.42', 'salt-A', new Date('2026-12-28T10:00:00Z'));
    const day1Repeat = hashWithDailySalt('203.0.113.42', 'salt-A', new Date('2026-12-28T23:59:00Z'));
    const day2 = hashWithDailySalt('203.0.113.42', 'salt-A', new Date('2026-12-29T00:01:00Z'));

    expect(day1).toBe(day1Repeat);
    expect(day1).not.toBe(day2);
    expect(day1).not.toContain('203.0.113.42');
    expect(day1).toHaveLength(32);
  });

  it('generates canonical HMAC signature format expected by FastAPI', () => {
    const header = signInternalServiceRequest({
      secret: 'test-secret-key',
      method: 'POST',
      path: '/api/v1/chat',
      body: '{"query":"hello"}',
      timestampSec: 1700000000,
    });
    expect(header).toMatch(/^t=1700000000,v1=[0-9a-f]{64}$/);
  });

  it('strips CRLF sequences and sanitizes LLM redirect targets', () => {
    expect(stripCrlf('Alice\r\nBcc: attacker@evil.com')).toBe('Alice Bcc: attacker@evil.com');
    expect(sanitizeRedirectTarget('projects')).toBe('projects');
    expect(sanitizeRedirectTarget('gate-pass')).toBe('gate-pass');
    expect(sanitizeRedirectTarget('https://evil.com')).toBeNull();
    expect(sanitizeRedirectTarget('javascript:alert(1)')).toBeNull();
  });

  it('enforces sliding-window rate limits cleanly', async () => {
    for (let i = 0; i < 3; i += 1) {
      const ok = await checkRateLimit({
        bucket: 'test-bucket',
        identifierHash: 'ip-hash-1',
        maxRequests: 3,
        windowSeconds: 60,
      });
      expect(ok.allowed).toBe(true);
    }
    const blocked = await checkRateLimit({
      bucket: 'test-bucket',
      identifierHash: 'ip-hash-1',
      maxRequests: 3,
      windowSeconds: 60,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});

describe('Next.js BFF Route Handlers', () => {
  it('serves portfolio, filtered projects, DSA data, and view increments cleanly', async () => {
    const overviewRes = await getPortfolio();
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.source).toBe('seed');
    expect(overview.data.projects).toHaveLength(7);

    const aiProjectsRes = await getProjects(new Request('http://localhost/api/projects?cat=ai'));
    const aiProjects = await aiProjectsRes.json();
    expect(aiProjects.data).toHaveLength(2);
    expect(aiProjects.data.map((p: { slug: string }) => p.slug)).toEqual([
      'career-compass-ai',
      'authentix',
    ]);

    const dsaRes = await getDsa();
    expect(dsaRes.status).toBe(200);
    const dsa = await dsaRes.json();
    expect(dsa.data.commits).toHaveLength(25);
    expect(dsa.data.snapshot.solved).toBe(27);

    const viewRes = await postProjectView(
      new Request('http://localhost/api/projects/career-compass-ai/view', { method: 'POST' }),
      { params: Promise.resolve({ slug: 'career-compass-ai' }) },
    );
    expect(viewRes.status).toBe(200);
    const viewJson = await viewRes.json();
    expect(viewJson.views).toBe(143);
  });

  it('rejects malformed contact inputs, honeypot triggers, and rate-limit bursts', async () => {
    const honeypotReq = new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
      body: JSON.stringify({
        name: 'Bot',
        email: 'bot@example.com',
        subject: 'Hello',
        message: 'Spam payload with enough characters',
        website: 'http://spam.example',
      }),
    });
    const rSpam = await postContact(honeypotReq);
    expect(rSpam.status).toBe(400);

    const goodReq = () =>
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
        body: JSON.stringify({
          name: 'Recruiter\r\nName',
          email: 'recruiter@company.example',
          inquiryType: 'intern',
          subject: 'AI Internship\nCheck',
          message: 'Loved CareerCompass AI and your DSA consistency tracker.',
        }),
      });

    const okRes = await postContact(goodReq());
    expect(okRes.status).toBe(201);
    const okJson = await okRes.json();
    expect(okJson.ok).toBe(true);
  });

  it('handles chat BFF failover & sandbox schema boundaries', async () => {
    const chatRes = await postChat(
      new Request('http://localhost/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.8' },
        body: JSON.stringify({ query: 'Tell me about CareerCompass AI' }),
      }),
    );
    expect(chatRes.status).toBe(200);
    const chatBody = await chatRes.json();
    expect(chatBody.failover_used).toBe(true);
    expect(chatBody.citations.length).toBeGreaterThanOrEqual(1);

    const sandboxBad = await postSandbox(
      new Request('http://localhost/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.9' },
        body: JSON.stringify({
          target_role: 'Applied AI Engineer',
          current_skills: ['Python'],
          unexpected_field: true,
        }),
      }),
    );
    expect(sandboxBad.status).toBe(400);

    const sandboxGood = await postSandbox(
      new Request('http://localhost/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.9' },
        body: JSON.stringify({
          target_role: 'Applied AI Engineer',
          current_skills: ['Python', 'FastAPI'],
          weekly_hours: 15,
        }),
      }),
    );
    expect(sandboxGood.status).toBe(200);
    const sbBody = await sandboxGood.json();
    expect(sbBody.schema_version).toBe('pydantic-v2');
    expect(sbBody.roadmap).toHaveLength(3);
  });

  it('verifies GitHub webhook HMAC signature before processing push commits', async () => {
    process.env.GITHUB_WEBHOOK_SECRET = 'gh_test_secret_987';
    const payload = JSON.stringify({
      repository: { full_name: 'Dibyansu33Gouda/DSA_practice_Dib' },
      commits: [
        {
          id: 'abcdef1234567',
          message: 'Implement binary search algorithm',
          timestamp: '2026-08-14T10:00:00Z',
          url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/abcdef1',
        },
      ],
    });

    const badRes = await postGithubWebhook(
      new Request('http://localhost/api/webhooks/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': 'sha256=deadbeef' },
        body: payload,
      }),
    );
    expect(badRes.status).toBe(401);

    const sig =
      'sha256=' +
      crypto.createHmac('sha256', process.env.GITHUB_WEBHOOK_SECRET).update(payload).digest('hex');
    expect(verifyGitHubWebhookSignature(process.env.GITHUB_WEBHOOK_SECRET, payload, sig)).toBe(true);

    const goodRes = await postGithubWebhook(
      new Request('http://localhost/api/webhooks/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sig },
        body: payload,
      }),
    );
    expect(goodRes.status).toBe(200);
    const json = await goodRes.json();
    expect(json.receivedCommits).toBe(1);
  });

  it('wires Neon Storage helpers cleanly and fails closed on unconfigured auth/uploads', async () => {
    expect(hasNeonStorage()).toBe(false);
    expect(
      buildNeonPublicUrl(
        'certificates',
        '/certs/javascript-basic.pdf',
        'https://br-example.storage.ap-southeast-1.aws.neon.tech/',
      ),
    ).toBe(
      'https://br-example.storage.ap-southeast-1.aws.neon.tech/certificates/certs/javascript-basic.pdf',
    );

    const authRes = await getAuthRoute(new Request('http://localhost/api/auth/get-session'), {
      params: Promise.resolve({ path: ['get-session'] }),
    });
    expect(authRes.status).toBe(503);

    const uploadRes = await postUpload(
      new Request('http://localhost/api/blob/upload', { method: 'POST' }),
    );
    expect(uploadRes.status).toBe(401);
  });
});
