import { z } from 'zod';

/**
 * Account rules shared by the sign-up form (instant feedback in the browser)
 * and the API (the real check, because anyone can call an API directly).
 */

export const ROLES = ['learner', 'instructor', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const emailSchema = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .min(1, { error: 'Enter your email address.' })
  .max(254, { error: 'This email address is too long.' })
  .pipe(z.email({ error: 'Enter a valid email address, like name@example.com.' }));

/**
 * Length is what makes a password strong. Current guidance (NIST SP 800-63B) is to require
 * a minimum length and allow long passphrases, rather than forcing symbols and digits.
 */
export const passwordSchema = z
  .string({ error: 'Enter a password.' })
  .min(PASSWORD_MIN, { error: `Use at least ${PASSWORD_MIN} characters.` })
  .max(PASSWORD_MAX, { error: `Use at most ${PASSWORD_MAX} characters.` });

export const nameSchema = z
  .string({ error: 'Enter your name.' })
  .trim()
  .min(1, { error: 'Enter your name.' })
  .max(80, { error: 'Use at most 80 characters.' });

export const signupSchema = z
  .object({ name: nameSchema, email: emailSchema, password: passwordSchema })
  .refine((data) => data.password.toLowerCase() !== data.email, {
    error: 'Your password can’t be the same as your email.',
    path: ['password'],
  });
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: 'Enter your password.' }).max(PASSWORD_MAX),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

const tokenSchema = z.string().trim().min(20).max(200);

export const resetPasswordSchema = z.object({ token: tokenSchema, password: passwordSchema });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const verifyEmailSchema = z.object({ token: tokenSchema });

export const updateProfileSchema = z.object({
  name: nameSchema,
  headline: z.string().trim().max(120, { error: 'Use at most 120 characters.' }).default(''),
  bio: z.string().trim().max(1000, { error: 'Use at most 1,000 characters.' }).default(''),
});
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: 'Enter your current password.' }).max(PASSWORD_MAX),
    newPassword: passwordSchema,
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    error: 'Choose a password different from your current one.',
    path: ['newPassword'],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1, { error: 'Enter your password to confirm.' }).max(PASSWORD_MAX),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

/** What the API sends about the signed-in user. Never includes the password hash. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  emailVerified: boolean;
  headline: string;
  bio: string;
  avatarUrl: string | null;
  createdAt: string;
}

/** One signed-in device, for the "Where you're signed in" list. */
export interface SessionInfo {
  id: string;
  device: string;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}
