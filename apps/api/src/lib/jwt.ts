import { errors, jwtVerify, SignJWT } from 'jose';
import { env } from '../config/env.js';

/**
 * Access tokens are JWTs (JSON Web Tokens): small signed messages saying
 * "this is user X, on session Y", valid for 15 minutes. The server can check the
 * signature without a database lookup; nobody can change the content without the secret.
 */
export const ACCESS_TOKEN_TTL_SEC = 15 * 60;
const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const ISSUER = 'meridian';

export interface AccessClaims {
  sub: string; // user id ("subject")
  sid: string; // session id
}

export function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ sid: claims.sid })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SEC}s`)
    .sign(secret);
}

export type VerifyResult =
  { ok: true; claims: AccessClaims } | { ok: false; reason: 'expired' | 'invalid' };

export async function verifyAccessToken(token: string): Promise<VerifyResult> {
  try {
    const { payload } = await jwtVerify(token, secret, { issuer: ISSUER, algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
      return { ok: false, reason: 'invalid' };
    }
    return { ok: true, claims: { sub: payload.sub, sid: payload.sid } };
  } catch (err) {
    return { ok: false, reason: err instanceof errors.JWTExpired ? 'expired' : 'invalid' };
  }
}
