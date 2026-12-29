import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

let _redis: Redis | null = null;
const _limiters = new Map<string, Ratelimit>();
const _localWindows = new Map<string, number[]>();

export function hasUpstashRedis(): boolean {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim() ?? '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ?? '';
  return Boolean(
    url.startsWith('https://') &&
      !url.includes('example.upstash') &&
      token &&
      !token.startsWith('your_'),
  );
}

function getRedisClient(): Redis | null {
  if (!hasUpstashRedis()) return null;
  if (!_redis) {
    _redis = Redis.fromEnv();
  }
  return _redis;
}

export interface RateLimitVerdict {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAtMs: number;
  backend: 'upstash' | 'memory-dev' | 'unconfigured';
}

/**
 * Sliding-window rate limiter backed by Upstash Redis in production,
 * with a deterministic bounded in-memory sliding window for local/unit tests.
 */
export async function checkRateLimit(params: {
  bucket: string;
  identifierHash: string;
  maxRequests: number;
  windowSeconds: number;
}): Promise<RateLimitVerdict> {
  const { bucket, identifierHash, maxRequests, windowSeconds } = params;
  const redis = getRedisClient();

  if (redis) {
    const key = `${bucket}:${maxRequests}:${windowSeconds}s`;
    let limiter = _limiters.get(key);
    if (!limiter) {
      limiter = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(maxRequests, `${windowSeconds} s`),
        prefix: `portfolio:rl:${bucket}`,
      });
      _limiters.set(key, limiter);
    }
    try {
      const res = await limiter.limit(identifierHash);
      return {
        allowed: res.success,
        remaining: res.remaining,
        limit: res.limit,
        resetAtMs: res.reset,
        backend: 'upstash',
      };
    } catch (err) {
      console.error('Upstash rate limit check failed:', err);
    }
  }

  // Deterministic sliding-window fallback for local tests / unprovisioned preview
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const memKey = `${bucket}:${identifierHash}`;
  const existing = (_localWindows.get(memKey) ?? []).filter((ts) => now - ts < windowMs);
  if (existing.length >= maxRequests) {
    _localWindows.set(memKey, existing);
    return {
      allowed: false,
      remaining: 0,
      limit: maxRequests,
      resetAtMs: existing[0] + windowMs,
      backend: process.env.NODE_ENV === 'production' ? 'unconfigured' : 'memory-dev',
    };
  }
  existing.push(now);
  _localWindows.set(memKey, existing);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.length),
    limit: maxRequests,
    resetAtMs: now + windowMs,
    backend: process.env.NODE_ENV === 'production' ? 'unconfigured' : 'memory-dev',
  };
}

/**
 * Resets in-memory test rate-limit windows between automated test assertions.
 */
export function resetLocalRateLimitsForTest(): void {
  _localWindows.clear();
}

/**
 * Upstash Redis read-through cache helper keeping public reads <50ms.
 */
export async function getCachedOrFetch<T>(
  cacheKey: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<{ data: T; cacheHit: boolean }> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const cached = await redis.get<T>(cacheKey);
      if (cached !== null && cached !== undefined) {
        return { data: cached, cacheHit: true };
      }
    } catch (err) {
      console.error('Redis cache read error:', err);
    }
  }

  const fresh = await fetcher();

  if (redis) {
    try {
      await redis.set(cacheKey, fresh, { ex: ttlSeconds });
    } catch (err) {
      console.error('Redis cache write error:', err);
    }
  }
  return { data: fresh, cacheHit: false };
}

export async function invalidateCacheKeys(keys: string[]): Promise<void> {
  const redis = getRedisClient();
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    console.error('Redis cache invalidation error:', err);
  }
}
