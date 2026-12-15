import { z } from 'zod';

/** The AI tutor: requests, limits and the pieces of a streamed answer. */

/** Questions per day (UTC). Enrolled learners and staff get more than people trying a preview. */
export const TUTOR_DAILY_LIMIT = 40;
export const TUTOR_PREVIEW_DAILY_LIMIT = 5;
export const TUTOR_MESSAGE_MAX = 1000;
/** How much of the conversation is sent back with each question (the AI has no memory). */
export const TUTOR_HISTORY_MAX = 10;

export const tutorRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, { error: 'Type a question first.' })
    .max(TUTOR_MESSAGE_MAX, {
      error: `Questions can be up to ${TUTOR_MESSAGE_MAX.toLocaleString('en')} characters.`,
    }),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(8000),
      }),
    )
    .max(TUTOR_HISTORY_MAX)
    .default([]),
});
export type TutorRequest = z.input<typeof tutorRequestSchema>;

export interface TutorStatus {
  enabled: boolean;
  dailyLimit: number;
  remaining: number;
}

/**
 * The answer arrives as lines of JSON ("NDJSON": one JSON object per line), so the browser can
 * show each piece the moment it arrives.
 */
export type TutorStreamEvent =
  | { type: 'start'; remaining: number }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };
