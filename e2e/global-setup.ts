/**
 * Runs once before the journeys: wipes the e2e database and loads the starter courses,
 * so every run starts from the same known state.
 */
export default async function globalSetup() {
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/meridian-e2e';
  const mongoose = (await import('mongoose')).default;
  const { seedStarterContent } = await import('../apps/api/src/seed/seed.js');
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await seedStarterContent();
  await mongoose.disconnect();
}
