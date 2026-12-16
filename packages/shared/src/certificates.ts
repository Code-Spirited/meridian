/** Certificates: earned by finishing a course, checkable by anyone with the code. */

/**
 * "MRD-7K4P-Q2XM". The letters avoid look-alikes (no 0/O, 1/I/L), so a code read aloud or
 * typed from paper is hard to get wrong.
 */
export const CERTIFICATE_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CERTIFICATE_CODE_PATTERN = /^MRD-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;

export interface CertificateInfo {
  code: string;
  /** Copied when the certificate was issued: a certificate records a moment. */
  learnerName: string;
  courseTitle: string;
  courseSlug: string;
  instructorName: string;
  issuedAt: string;
  /** Set if the certificate was withdrawn (for example, the course was refunded). */
  revokedAt: string | null;
}
