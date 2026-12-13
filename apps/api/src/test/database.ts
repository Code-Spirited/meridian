import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { testOutbox } from '../lib/mailer.js';

/**
 * Gives a test file its own temporary MongoDB, running in memory.
 * Tests never touch your real data, start from an empty database each time,
 * and work on any computer (no MongoDB installation needed).
 */
export function useTestDatabase() {
  let server: MongoMemoryServer;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri());
    // Build unique indexes (e.g. one account per email) before tests rely on them.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  }, 120_000);

  afterEach(async () => {
    const collections = await mongoose.connection.db!.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
    testOutbox.length = 0;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server?.stop();
  });
}

/** Extracts the one-time token from the newest email in the test outbox. */
export function tokenFromLastEmail(): string {
  const mail = testOutbox.at(-1);
  const match = mail?.text.match(/token=([\w%-]+)/);
  if (!match?.[1]) throw new Error('No token found in the last email');
  return decodeURIComponent(match[1]);
}
