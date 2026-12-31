import { z } from "zod";
import { runMigrations } from "@/database/run-migrations.js";

await runMigrations(z.url().parse(process.env.DATABASE_OWNER_URL));
process.stdout.write("The database is up to date.\n");
