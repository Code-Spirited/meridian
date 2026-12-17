import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

/**
 * Sends email. Four modes, first match wins:
 * - tests → emails are collected in `testOutbox` so tests can read the links;
 * - BREVO_API_KEY set → sent through Brevo's web API (HTTPS, port 443). This is the one
 *   for Render's free plan, which blocks the usual email ports (SMTP: 25, 465, 587);
 * - SMTP_URL set → sent through that email server (hosts that allow SMTP);
 * - otherwise (development) → printed in the API log, so you can open the link from there.
 */
export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export const testOutbox: Mail[] = [];

/** "Meridian <hello@example.com>" → { name: 'Meridian', email: 'hello@example.com' } */
export function parseAddress(from: string): { name: string; email: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  return match
    ? { name: match[1]!.replace(/^"|"$/g, '') || 'Meridian', email: match[2]!.trim() }
    : { name: 'Meridian', email: from.trim() };
}

/** Sends one email through Brevo's transactional email API. Throws if Brevo refuses it. */
export async function sendWithBrevo(mail: Mail, apiKey: string, from: string): Promise<void> {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      sender: parseAddress(from),
      to: [{ email: mail.to }],
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    // Brevo explains refusals in plain words (e.g. "sender not valid"); keep that, never the key.
    const reason = (await response.text().catch(() => '')).slice(0, 300);
    throw new Error(`Brevo refused the email (HTTP ${response.status}): ${reason}`);
  }
}

let transporter: Transporter | null = null;
if (!env.BREVO_API_KEY && env.SMTP_URL) transporter = nodemailer.createTransport(env.SMTP_URL);

export async function sendMail(mail: Mail): Promise<void> {
  if (env.NODE_ENV === 'test') {
    testOutbox.push(mail);
    return;
  }
  if (!env.BREVO_API_KEY && !transporter) {
    logger.info(
      `\n📧 Email (not sent: no BREVO_API_KEY or SMTP_URL)\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`,
    );
    return;
  }
  try {
    if (env.BREVO_API_KEY) await sendWithBrevo(mail, env.BREVO_API_KEY, env.MAIL_FROM);
    else await transporter!.sendMail({ from: env.MAIL_FROM, ...mail });
  } catch (err) {
    // An email problem must not break sign-up; it is logged so it can be fixed.
    logger.error({ err, to: mail.to, subject: mail.subject }, 'Email could not be sent');
  }
}
