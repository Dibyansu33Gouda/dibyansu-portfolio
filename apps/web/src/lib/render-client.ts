import { signInternalServiceRequest } from './security';

export interface RenderProxyResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export function getRenderApiBaseUrl(): string | null {
  const raw = process.env.RENDER_API_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, '');
}

/**
 * Sends a signed server-to-server POST request from Vercel BFF to Render FastAPI.
 * Uses tight timeouts so Render cold starts degrade gracefully to edge failover.
 */
export async function postSignedToRender<T>(params: {
  path: string;
  payload: unknown;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<RenderProxyResult<T>> {
  const baseUrl = getRenderApiBaseUrl();
  const secret = process.env.INTERNAL_AUTH_SECRET?.trim();
  if (!baseUrl || !secret) {
    return {
      ok: false,
      status: 503,
      error: 'Render upstream or internal auth secret is not configured',
    };
  }

  const body = JSON.stringify(params.payload);
  const sigHeader = signInternalServiceRequest({
    secret,
    method: 'POST',
    path: params.path,
    body,
  });

  const fetcher = params.fetchImpl ?? fetch;
  try {
    const res = await fetcher(`${baseUrl}${params.path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Service-Auth': sigHeader,
      },
      body,
      signal: AbortSignal.timeout(params.timeoutMs ?? 8000),
      cache: 'no-store',
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        status: res.status,
        error: errText || `Render upstream responded with ${res.status}`,
      };
    }

    const json = (await res.json()) as T;
    return { ok: true, status: res.status, data: json };
  } catch (err) {
    return {
      ok: false,
      status: 504,
      error: err instanceof Error ? err.message : 'Render upstream timeout or network error',
    };
  }
}

/**
 * Silent pre-warm probe to wake a sleeping Render free-tier dyno in the background.
 */
export async function pingRenderHealth(fetchImpl: typeof fetch = fetch): Promise<{
  reachable: boolean;
  status?: number;
}> {
  const baseUrl = getRenderApiBaseUrl();
  if (!baseUrl) return { reachable: false };
  try {
    const res = await fetchImpl(`${baseUrl}/api/v1/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(3500),
      cache: 'no-store',
    });
    return { reachable: res.ok, status: res.status };
  } catch {
    return { reachable: false };
  }
}
