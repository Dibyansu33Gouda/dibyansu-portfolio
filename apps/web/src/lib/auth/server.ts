import type { NeonAuth } from "@neon/auth/next/server";
import { OWNER_PROFILE } from "@/db/seed-data";

export function hasNeonAuthConfig(): boolean {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  return Boolean(baseUrl && baseUrl.startsWith("http") && secret && secret.length >= 32);
}

let _auth: NeonAuth | null = null;

/**
 * Lazy Neon Auth server instance so Next.js build & Vitest without Auth secrets never load ESM next/headers eagerly.
 */
export async function getNeonAuth(): Promise<NeonAuth | null> {
  if (!hasNeonAuthConfig()) return null;
  if (!_auth) {
    const { createNeonAuth } = await import("@neon/auth/next/server");
    _auth = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!.trim(),
      cookies: {
        secret: process.env.NEON_AUTH_COOKIE_SECRET!.trim(),
        sessionDataTtl: 300,
      },
    });
  }
  return _auth;
}

/**
 * Verifies an active Neon Auth session whose verified email matches the portfolio owner allowlist.
 */
export async function isNeonAdminSession(): Promise<boolean> {
  const auth = await getNeonAuth();
  if (!auth) return false;
  try {
    const { data } = await auth.getSession();
    const email = data?.user?.email?.trim().toLowerCase();
    if (!email) return false;
    const allowed = new Set(
      [OWNER_PROFILE.email, process.env.CONTACT_TO_EMAIL ?? ""]
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean),
    );
    return allowed.has(email);
  } catch {
    return false;
  }
}
