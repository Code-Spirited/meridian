/**
 * Development only: creates (or refreshes) a confirmed learner account in the LOCAL database
 * for trying the signed-in pages, enrolled in two starter courses with some progress.
 * Usage: npm run dev-user -w @meridian/api -- <email> <password>
 */
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { env } from '../config/env.js';
import { hashPassword } from '../lib/password.js';
import { Course } from '../models/course.model.js';
import { Enrollment } from '../models/enrollment.model.js';
import { User } from '../models/user.model.js';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: npm run dev-user -w @meridian/api -- <email> <password>');
  process.exit(1);
}
if (env.NODE_ENV === 'production' || !/localhost|127\.0\.0\.1/.test(env.MONGODB_URI)) {
  console.error('Refusing: this script only runs against a local development database.');
  process.exit(1);
}

await connectDatabase(env.MONGODB_URI);
const user = await User.findOneAndUpdate(
  { email },
  {
    $set: {
      name: 'Asha Learner',
      passwordHash: await hashPassword(password),
      emailVerifiedAt: new Date(),
      headline: 'Learning something new every day',
      bio: 'A test learner for trying Meridian locally.',
    },
  },
  { upsert: true, new: true },
);
const courses = await Course.find({ status: 'published', priceCents: 0 }).limit(2);
for (const [i, course] of courses.entries()) {
  const lessonIds = course.sections.flatMap((s) => s.lessonIds);
  const done = lessonIds.slice(0, i === 0 ? 3 : 1);
  await Enrollment.findOneAndUpdate(
    { userId: user._id, courseId: course._id },
    {
      $set: {
        completedLessonIds: done,
        lastLessonId: done.at(-1) ?? null,
        percent: Math.round((done.length / lessonIds.length) * 100),
      },
      $setOnInsert: { source: 'free' },
    },
    { upsert: true },
  );
}
console.log(`✔ Test learner ready: ${email} (enrolled in ${courses.length} courses)`);
await disconnectDatabase();
