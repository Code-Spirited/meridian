import { randomInt } from 'node:crypto';
import { trusted, type Types } from 'mongoose';
import {
  CERTIFICATE_CODE_ALPHABET,
  CERTIFICATE_CODE_PATTERN,
  type CertificateInfo,
} from '@meridian/shared';
import { env } from '../../config/env.js';
import { renderCertificatePdf } from '../../lib/certificate-pdf.js';
import { logger } from '../../lib/logger.js';
import { AppError } from '../../middleware/errors.js';
import { Certificate, type CertificateDocument } from '../../models/certificate.model.js';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { User } from '../../models/user.model.js';

/**
 * Certificates. Issued automatically the moment a course is completed (every lesson done,
 * every quiz passed). Anyone with the code can check one, which is what makes it worth sharing.
 */

/** "MRD-7K4P-Q2XM": 31⁸ ≈ 850 billion possibilities, drawn with a secure random generator. */
export function newCertificateCode(): string {
  const pick = () => CERTIFICATE_CODE_ALPHABET[randomInt(CERTIFICATE_CODE_ALPHABET.length)];
  const block = () => Array.from({ length: 4 }, pick).join('');
  return `MRD-${block()}-${block()}`;
}

export const verifyUrlFor = (code: string) => `${env.APP_ORIGIN}/certificates/${code}`;

function toInfo(c: CertificateDocument): CertificateInfo {
  return {
    code: c.code,
    learnerName: c.learnerName,
    courseTitle: c.courseTitle,
    courseSlug: c.courseSlug,
    instructorName: c.instructorName,
    issuedAt: c.issuedAt.toISOString(),
    revokedAt: c.revokedAt?.toISOString() ?? null,
  };
}

const isDuplicate = (err: unknown) => (err as { code?: number }).code === 11000;

/**
 * Issues the certificate for (learner, course), once. Safe to call again: it returns the
 * existing one. The names are copied now, so later renames don't change what was earned.
 */
export async function issueCertificate(
  userId: Types.ObjectId | string,
  courseId: Types.ObjectId | string,
): Promise<string | null> {
  const existing = await Certificate.findOne({ userId, courseId }, { code: 1 }).lean();
  if (existing) return existing.code;

  const [user, course] = await Promise.all([
    User.findById(userId, { name: 1 }).lean(),
    Course.findById(courseId, { title: 1, slug: 1, instructorId: 1 }).lean(),
  ]);
  if (!user || !course) return null;
  const instructor = await User.findById(course.instructorId, { name: 1 }).lean();

  // A new random code collides with an existing one almost never; if it does, draw again.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const created = await Certificate.create({
        code: newCertificateCode(),
        userId,
        courseId,
        learnerName: user.name,
        courseTitle: course.title,
        courseSlug: course.slug,
        instructorName: instructor?.name ?? 'Meridian',
        issuedAt: new Date(),
      });
      return created.code;
    } catch (err) {
      if (!isDuplicate(err)) throw err;
      // Two requests finished the course at once: the other one already issued it.
      const raced = await Certificate.findOne({ userId, courseId }, { code: 1 }).lean();
      if (raced) return raced.code;
    }
  }
  logger.error({ courseId }, 'Could not issue a certificate after 5 attempts');
  return null;
}

/**
 * The learner's certificates. Also issues any that are missing (courses completed before
 * certificates existed), so nobody loses one they earned.
 */
export async function listMine(userId: string): Promise<CertificateInfo[]> {
  const completed = await Enrollment.find(
    { userId, status: 'active', completedAt: trusted({ $ne: null }) },
    { courseId: 1 },
  ).lean();
  const have = new Set(
    (await Certificate.find({ userId }, { courseId: 1 }).lean()).map((c) => c.courseId.toString()),
  );
  for (const e of completed) {
    if (!have.has(e.courseId.toString())) await issueCertificate(userId, e.courseId);
  }
  const certificates = await Certificate.find({ userId }).sort({ issuedAt: -1 });
  return certificates.map(toInfo);
}

async function findByCode(code: string) {
  const normalized = code.trim().toUpperCase();
  const certificate = CERTIFICATE_CODE_PATTERN.test(normalized)
    ? await Certificate.findOne({ code: normalized })
    : null;
  if (!certificate) {
    throw new AppError(
      404,
      'CERTIFICATE_NOT_FOUND',
      'No certificate has this code. Check the code for typos.',
    );
  }
  return certificate;
}

/** Public: anyone with the code sees who earned what, and when. Nothing else. */
export async function verify(code: string): Promise<CertificateInfo> {
  return toInfo(await findByCode(code));
}

export async function pdfFor(code: string): Promise<{ code: string; pdf: Buffer }> {
  const certificate = await findByCode(code);
  if (certificate.revokedAt) {
    throw new AppError(410, 'CERTIFICATE_REVOKED', 'This certificate was withdrawn.');
  }
  const pdf = await renderCertificatePdf({
    code: certificate.code,
    learnerName: certificate.learnerName,
    courseTitle: certificate.courseTitle,
    instructorName: certificate.instructorName,
    issuedAt: certificate.issuedAt,
    verifyUrl: verifyUrlFor(certificate.code),
  });
  return { code: certificate.code, pdf };
}

/** A refunded course no longer counts as earned. The record stays, marked as withdrawn. */
export async function revokeFor(
  userId: Types.ObjectId,
  courseId: Types.ObjectId,
  reason: string,
): Promise<void> {
  await Certificate.updateOne(
    { userId, courseId, revokedAt: null },
    { revokedAt: new Date(), revokedReason: reason },
  );
}

/** Account deletion: certificates carry the person's name, so they go with the account. */
export async function deleteCertificatesByUser(userId: string): Promise<void> {
  await Certificate.deleteMany({ userId });
}
