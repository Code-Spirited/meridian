import { hash, verify } from '@node-rs/argon2';

/**
 * Password hashing with argon2id, the algorithm recommended by OWASP.
 * It is deliberately slow and memory-hungry, so guessing passwords from a stolen hash
 * would take an attacker an impractical amount of time and hardware.
 * Settings: OWASP's minimum recommendation (19 MiB memory, 2 iterations, 1 thread).
 */
const options = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export function hashPassword(password: string): Promise<string> {
  return hash(password, options);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/**
 * A real hash of a random password, checked when an email is NOT registered.
 * Without it, "unknown email" would answer faster than "wrong password", and an attacker
 * could measure the difference to find out who has an account (a "timing attack").
 */
let dummyHash: Promise<string> | null = null;
export function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword(`dummy-${Math.random()}`);
  return dummyHash;
}
