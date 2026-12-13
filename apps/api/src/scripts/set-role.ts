/**
 * Gives or removes a role for an existing account, from the command line.
 * This is how the very first admin is created: there is no admin yet to do it in the app.
 *
 *   npm run set-role -w @meridian/api -- someone@example.com admin
 *   npm run set-role -w @meridian/api -- someone@example.com admin --remove
 */
import { ROLES, type Role } from '@meridian/shared';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { User } from '../models/user.model.js';

const [email, role, flag] = process.argv.slice(2);
if (!email || !role || !ROLES.includes(role as Role)) {
  console.error(`Usage: set-role <email> <${ROLES.join('|')}> [--remove]`);
  process.exit(1);
}

await connectDatabase(env.MONGODB_URI);
const update = flag === '--remove' ? { $pull: { roles: role } } : { $addToSet: { roles: role } };
const user = await User.findOneAndUpdate({ email: email.toLowerCase() }, update, { new: true });
console.log(
  user
    ? `✔ ${user.email} now has roles: ${user.roles.join(', ')}`
    : `✘ No account found for ${email}`,
);
await disconnectDatabase();
process.exit(user ? 0 : 1);
