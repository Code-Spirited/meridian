import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

/**
 * Sends email. Three modes:
 * - SMTP_URL set → real emails through that email server.
 * - development without SMTP_URL → the email is printed in the API log (open the link from there).
 * - tests → emails are collected in `testOutbox` so tests can read the links.
 */
export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export const testOutbox: Mail[] = [];

let transporter: Transporter | null = null;
if (env.SMTP_URL) transporter = nodemailer.createTransport(env.SMTP_URL);

export async function sendMail(mail: Mail): Promise<void> {
  if (env.NODE_ENV === 'test') {
    testOutbox.push(mail);
    return;
  }
  if (!transporter) {
    logger.info(
      `\n📧 Email (not sent: no SMTP_URL)\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`,
    );
    return;
  }
  try {
    await transporter.sendMail({ from: env.MAIL_FROM, ...mail });
  } catch (err) {
    // An email problem must not break sign-up; it is logged so it can be fixed.
    logger.error({ err, to: mail.to, subject: mail.subject }, 'Email could not be sent');
  }
}
