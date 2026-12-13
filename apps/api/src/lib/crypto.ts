import { createHash, randomBytes } from 'node:crypto';

/** A long random value that cannot be guessed (256 bits), safe to put in a URL or cookie. */
export function randomToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * SHA-256 hash of a token. Random tokens are already unguessable, so a fast hash is enough
 * here; passwords (which people choose, and which can be guessed) use slow argon2 instead.
 */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
