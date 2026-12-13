import { APP_NAME } from '@meridian/shared';
import { env } from '../../config/env.js';
import type { Mail } from '../../lib/mailer.js';

/** Email content. Each email has a plain-text version (for any email app) and an HTML version. */
function layout(title: string, body: string, action: { label: string; url: string }): string {
  return `<!doctype html><html><body style="margin:0;background:#F7F5F1;font-family:Helvetica,Arial,sans-serif;color:#1B1A17">
<div style="max-width:520px;margin:0 auto;padding:40px 24px">
<p style="font-weight:700;font-size:18px;margin:0 0 32px">${APP_NAME}</p>
<div style="background:#fff;border-radius:20px;padding:32px">
<h1 style="font-size:22px;margin:0 0 16px">${title}</h1>
<p style="font-size:15px;line-height:1.6;color:#4a463f;margin:0 0 24px">${body}</p>
<a href="${action.url}" style="display:inline-block;background:#F5B21B;color:#1B1A17;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px">${action.label}</a>
<p style="font-size:13px;color:#6B665E;margin:24px 0 0">If the button doesn’t work, copy this link into your browser:<br>${action.url}</p>
</div></div></body></html>`;
}

export function verifyEmailMail(to: string, name: string, token: string): Mail {
  const url = `${env.APP_ORIGIN}/verify-email?token=${encodeURIComponent(token)}`;
  return {
    to,
    subject: `Confirm your email for ${APP_NAME}`,
    text: `Hi ${name},\n\nPlease confirm your email address by opening this link:\n${url}\n\nThe link works for 24 hours. If you didn’t create a ${APP_NAME} account, you can ignore this email.`,
    html: layout(
      'Confirm your email',
      `Hi ${escapeHtml(name)}, please confirm this is your email address. The link works for 24 hours.`,
      { label: 'Confirm email', url },
    ),
  };
}

export function resetPasswordMail(to: string, name: string, token: string): Mail {
  const url = `${env.APP_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`;
  return {
    to,
    subject: `Reset your ${APP_NAME} password`,
    text: `Hi ${name},\n\nSomeone (hopefully you) asked to reset your password. Open this link to choose a new one:\n${url}\n\nThe link works for 1 hour. If you didn’t ask for this, ignore this email: your password stays the same.`,
    html: layout(
      'Reset your password',
      `Hi ${escapeHtml(name)}, open the link below to choose a new password. It works for 1 hour. If you didn’t ask for this, you can ignore this email.`,
      { label: 'Choose a new password', url },
    ),
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
