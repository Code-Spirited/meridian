/**
 * Checks that file storage works end to end, using Meridian's own storage code:
 *   npm run storage:check -w @meridian/api
 * With S3_* settings it tests the cloud bucket; without them, the local storage folder.
 * It saves a small test file, reads it back, checks privacy, and deletes it again.
 * Nothing secret is ever printed.
 */
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { deleteFile, fileSize, newKey, saveBuffer, signedDownloadUrl } from '../lib/storage.js';

const cloud = Boolean(env.S3_ENDPOINT);
const step = (ok: boolean, text: string) => {
  console.log(`${ok ? '✔' : '✘'} ${text}`);
  if (!ok) process.exitCode = 1;
};

console.log(
  cloud ? `Cloud storage: bucket "${env.S3_BUCKET}" at ${env.S3_ENDPOINT}` : 'Local storage folder',
);

// The storage budget keeps a record of each file in the database, so connect to it first.
await connectDatabase(env.MONGODB_URI);

const key = newKey('storage-check', 'webp');
const data = Buffer.from('Meridian storage check: if you can read this, storage works.');
try {
  await saveBuffer('private', key, data);
  step(true, 'Saved a small test file');

  step((await fileSize('private', key)) === data.length, 'Its size reads back correctly');

  if (cloud) {
    const signed = (await signedDownloadUrl('private', key))!;
    const piece = await fetch(signed, { headers: { Range: 'bytes=0-7' } });
    step(
      piece.status === 206 && (await piece.text()) === 'Meridian',
      'A signed link reads a piece of it (the way videos play)',
    );

    const unsigned = await fetch(signed.split('?')[0]!);
    step(
      unsigned.status === 401 || unsigned.status === 403,
      `Without a signature it is refused (HTTP ${unsigned.status}): the bucket is private`,
    );
  }
} catch (err) {
  step(false, `Storage error: ${(err as Error).name}: ${(err as Error).message}`);
} finally {
  try {
    await deleteFile('private', key);
    step((await fileSize('private', key)) === null, 'Deleted it again');
  } catch (err) {
    step(false, `Could not delete the test file: ${(err as Error).message}`);
  }
}
await disconnectDatabase();
