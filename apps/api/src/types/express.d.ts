import type { UserDocument } from '../models/user.model.js';

// Adds our own fields to Express's Request type, so TypeScript knows they exist.
declare global {
  namespace Express {
    interface Request {
      /** The signed-in user, set by the `authenticate` middleware. */
      user?: UserDocument;
      /** The id of the current login session (device). */
      sessionId?: string;
    }
  }
}

export {};
