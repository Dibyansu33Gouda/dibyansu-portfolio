import { Resend } from 'resend';
import { getDb, hasDatabaseUrl } from '@/db';
import { contactInquiries } from '@/db/schema';
import { verifyHumanRequest } from '@/lib/bot-guard';
import { checkRateLimit } from '@/lib/ratelimit';
import {
  contactRequestSchema,
  extractClientIp,
  hashWithDailySalt,
} from '@/lib/security';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function POST(request: Request) {
  try {
    const botCheck = await verifyHumanRequest();
    if (!botCheck.allowed) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    const rawIp = extractClientIp(request);
    const ipHash = hashWithDailySalt(rawIp);
    const uaHash = hashWithDailySalt(request.headers.get('user-agent') ?? 'unknown');

    const rl = await checkRateLimit({
      bucket: 'contact',
      identifierHash: ipHash,
      maxRequests: 5,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return Response.json(
        { error: 'Too many messages sent. Please try again later.' },
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = contactRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const { name, email, inquiryType, subject, message } = parsed.data;
    let resendId: string | null = null;
    let emailDelivered = false;
    let status = 'stored';

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio <onboarding@resend.dev>';
    const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || 'babugoudaa44@gmail.com';

    if (resendKey && !resendKey.startsWith('re_your')) {
      try {
        const resend = new Resend(resendKey);
        const sent = await resend.emails.send({
          from: fromEmail,
          to: [toEmail],
          replyTo: email,
          subject: `[Portfolio · ${inquiryType}] ${subject}`,
          text: `From: ${name} <${email}>\nCategory: ${inquiryType}\n\n${message}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; line-height:1.5;">
              <p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
              <p><strong>Category:</strong> ${escapeHtml(inquiryType)}</p>
              <hr />
              <pre style="white-space:pre-wrap;font-family:inherit;">${escapeHtml(message)}</pre>
            </div>
          `,
        });
        if (!sent.error && sent.data?.id) {
          resendId = sent.data.id;
          emailDelivered = true;
          status = 'delivered';
        } else {
          console.error('Resend send returned error:', sent.error);
          status = 'email_failed';
        }
      } catch (mailErr) {
        console.error('Resend exception:', mailErr);
        status = 'email_failed';
      }
    }

    let persisted = false;
    let inquiryId: number | null = null;
    if (hasDatabaseUrl()) {
      try {
        const db = getDb();
        const [inserted] = await db
          .insert(contactInquiries)
          .values({
            name,
            email,
            inquiryType,
            subject,
            message,
            status,
            resendId,
            ipHash,
            userAgentHash: uaHash,
          })
          .returning({ id: contactInquiries.id });
        persisted = Boolean(inserted);
        inquiryId = inserted?.id ?? null;
      } catch (dbErr) {
        console.error('Neon contact persistence failed:', dbErr);
      }
    }

    return Response.json(
      {
        ok: true,
        id: inquiryId,
        status,
        emailDelivered,
        persisted,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error('Contact route error:', err);
    return Response.json({ error: 'Unable to submit contact inquiry' }, { status: 500 });
  }
}
