import { connection } from 'next/server';

/**
 * Ensures dynamic route evaluation under Next.js 16 `cacheComponents: true`
 * while gracefully allowing direct route invocation inside Vitest unit tests.
 */
export async function forceDynamicRoute(): Promise<void> {
  try {
    await connection();
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      'digest' in err &&
      String((err as { digest?: unknown }).digest).startsWith('NEXT_')
    ) {
      throw err;
    }
  }
}
