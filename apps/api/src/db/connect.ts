import mongoose from 'mongoose';
import { logger } from '../lib/logger.js';

/**
 * Connects to MongoDB through Mongoose.
 *
 * `sanitizeFilter` protects every query against "query injection": a trick where someone
 * sends `{ "$ne": null }` instead of a normal value to change what a query matches.
 */
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

export async function connectDatabase(uri: string): Promise<void> {
  mongoose.connection.on('disconnected', () => logger.warn('Database disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('Database reconnected'));

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5_000 });
  const { host, port, name } = mongoose.connection;
  logger.info(`Database connected: ${host}:${port}/${name}`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
