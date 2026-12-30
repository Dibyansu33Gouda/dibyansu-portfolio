import crypto from 'node:crypto';
import { z } from 'zod';

/**
 * Strips CR/LF characters to neutralize SMTP / HTTP header injection in mail fields.
 */
export function stripCrlf(value: string): string {
  return value.replace(/[\r\n\x00-\x1f\x7f]+/g, ' ').trim();
}

/**
 * Extracts best-effort client IP from Vercel / proxy headers without crashing in local tests.
 */
export function extractClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

/**
 * Hashes client IPs or User-Agent strings with a daily UTC salt so raw PII never enters Postgres.
 */
export function hashWithDailySalt(rawValue: string, salt?: string, now = new Date()): string {
  const effectiveSalt = salt ?? process.env.RATE_LIMIT_SALT ?? 'dev-local-salt';
  const dayBucket = now.toISOString().slice(0, 10);
  const key = `${effectiveSalt}:${dayBucket}`;
  return crypto.createHmac('sha256', key).update(rawValue).digest('hex').slice(0, 32);
}

/**
 * Canonical string shared verbatim between Vercel Next.js BFF signer and Render FastAPI verifier.
 */
export function canonicalServicePayload(
  timestampSec: number,
  method: string,
  path: string,
  bodyBytes: Uint8Array | Buffer | string,
): string {
  const bodySha = crypto.createHash('sha256').update(bodyBytes).digest('hex');
  return `${timestampSec}.${method.toUpperCase()}.${path}.${bodySha}`;
}

/**
 * Signs an outbound server-to-server request to Render FastAPI (`t=<unix>,v1=<hex>`).
 */
export function signInternalServiceRequest(params: {
  secret: string;
  method: string;
  path: string;
  body: string | Uint8Array | Buffer;
  timestampSec?: number;
}): string {
  const ts = params.timestampSec ?? Math.floor(Date.now() / 1000);
  const payload = canonicalServicePayload(ts, params.method, params.path, params.body);
  const sig = crypto.createHmac('sha256', params.secret).update(payload).digest('hex');
  return `t=${ts},v1=${sig}`;
}

/**
 * Constant-time verification for incoming GitHub `X-Hub-Signature-256` webhooks.
 */
export function verifyGitHubWebhookSignature(
  secret: string,
  rawBody: string | Buffer,
  signatureHeader: string | null,
): boolean {
  if (!secret || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const expected =
    'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const providedBuf = Buffer.from(signatureHeader, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Constant-time bearer check for signed owner admin actions.
 */
export function verifyAdminBearer(authHeader: string | null, secret?: string): boolean {
  const expectedSecret = secret ?? process.env.ADMIN_API_SECRET ?? '';
  if (!expectedSecret || !authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(expectedSecret, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const ALLOWED_CHAT_REDIRECTS = new Set([
  'home',
  'projects',
  'skills',
  'dsa',
  'certifications',
  'notes',
  'contact',
  'mail',
  'career-compass-ai',
  'authentix',
  'gate-pass',
  'fifa-2026-player-analysis',
  'python-todo-cli',
  'snake-game',
  'calculator',
]);

export function sanitizeRedirectTarget(candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;
  const normalized = candidate.trim().toLowerCase();
  return ALLOWED_CHAT_REDIRECTS.has(normalized) ? normalized : null;
}

export const chatRequestSchema = z
  .object({
    query: z.string().trim().min(2, 'Query is too short').max(1000, 'Query exceeds 1000 chars'),
    history: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(1200),
          })
          .strict(),
      )
      .max(8)
      .optional()
      .default([]),
    sessionId: z.string().trim().min(1).max(80).optional().default('anon'),
  })
  .strict();

export const sandboxRequestSchema = z
  .object({
    target_role: z.enum([
      'Applied AI Engineer',
      'Backend Python / FastAPI Engineer',
      'Full-Stack Next.js Engineer',
      'Data / ML Pipeline Intern',
    ]),
    current_skills: z.array(z.string().trim().min(1).max(50)).min(1).max(12),
    experience_level: z.enum(['student', 'intern', 'junior']).optional().default('student'),
    weekly_hours: z.number().int().min(2).max(60).optional().default(12),
  })
  .strict();

export const contactRequestSchema = z
  .object({
    name: z
      .string()
      .transform(stripCrlf)
      .pipe(z.string().min(2, 'Name must be at least 2 characters').max(100)),
    email: z.string().trim().email('Valid email address required').max(160),
    inquiryType: z.enum(['intern', 'collab', 'project', 'general']).optional().default('general'),
    subject: z
      .string()
      .transform(stripCrlf)
      .pipe(z.string().min(3, 'Subject is required').max(160)),
    message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
    // Optional invisible honeypot field that must stay empty
    website: z.string().max(0, 'Spam rejected').optional().default(''),
  })
  .strict();
