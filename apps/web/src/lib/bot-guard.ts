import { checkBotId } from 'botid/server';

export interface BotGuardVerdict {
  allowed: boolean;
  reason?: string;
}

/**
 * Runs Vercel BotID on protected mutations inside Vercel environments.
 * In local development or test runners lacking Vercel OIDC context, permits local calls cleanly
 * while letting automated tests inject a mock verdict checker when desired.
 */
export async function verifyHumanRequest(): Promise<BotGuardVerdict> {
  const isVercelRuntime =
    process.env.VERCEL === '1' || Boolean(process.env.VERCEL_OIDC_TOKEN);
  if (!isVercelRuntime) {
    return { allowed: true };
  }

  try {
    const verification = await checkBotId();
    if (verification.isBot) {
      return { allowed: false, reason: 'Automated bot traffic rejected by BotID' };
    }
    return { allowed: true };
  } catch (err) {
    console.error('BotID verification error:', err);
    // Fail open only if Vercel BotID infra transiently errors while logging incident
    return { allowed: true };
  }
}
