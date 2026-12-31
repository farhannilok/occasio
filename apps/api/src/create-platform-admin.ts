import { emailSchema } from "@occasio/contracts";
import { readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { createReadableCode } from "@/login/readable-code.js";
import { PlatformAdminService } from "@/platform/platform-admin.service.js";

/**
 * Adds a member of the Occasio team, or gives one a new password:
 *   pnpm platform:admin "Rahim Uddin" rahim@occasio.io
 */
const [name = "", typedEmail = ""] = process.argv.slice(2);
const email = emailSchema.safeParse(typedEmail);
if (!name.trim() || !email.success) {
  process.stderr.write('Usage: pnpm platform:admin "Full Name" name@example.com\n');
  process.exit(1);
}

const database = new Database(readEnv(process.env));
try {
  const password = createReadableCode();
  await new PlatformAdminService(database).saveWithPassword(name.trim(), email.data, password);
  process.stdout.write(`${email.data} can log in with this temporary password: ${password}\n`);
} finally {
  await database.onApplicationShutdown();
}
