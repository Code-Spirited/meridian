import { describe, expect, it } from 'vitest';
import { changePasswordSchema, emailSchema, signupSchema } from './auth.js';

describe('account rules', () => {
  it('normalizes email addresses (trim + lowercase)', () => {
    expect(emailSchema.parse('  Ana@Example.COM ')).toBe('ana@example.com');
  });

  it('rejects invalid emails with a helpful message', () => {
    const result = emailSchema.safeParse('ana@');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/valid email/);
  });

  it('requires passwords of at least 8 characters', () => {
    const result = signupSchema.safeParse({ name: 'Ana', email: 'a@b.co', password: 'short' });
    expect(result.success).toBe(false);
  });

  it('rejects a password equal to the email', () => {
    const result = signupSchema.safeParse({ name: 'Ana', email: 'ana@b.co', password: 'ana@b.co' });
    expect(result.success).toBe(false);
  });

  it('requires a new password different from the current one', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'same-password',
      newPassword: 'same-password',
    });
    expect(result.success).toBe(false);
  });
});
