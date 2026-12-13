/**
 * Loads the starter content into the database.
 *   npm run seed -w @meridian/api
 */
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { seedStarterContent } from '../seed/seed.js';

await connectDatabase(env.MONGODB_URI);
const result = await seedStarterContent();
console.log(`✔ Starter content ready: ${result.courses} courses, ${result.lessons} lessons.`);
await disconnectDatabase();
process.exit(0);
