import { z } from "zod";

const envSchema = z
  .object({
    // No default on purpose: a server that forgot this setting must not quietly
    // behave like a developer's computer.
    APP_ENV: z.enum(["development", "demo", "production"]),
    HOST: z.string().default("127.0.0.1"),
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    /** Organizations live one level below this: adsn.occasio.io when it is occasio.io. */
    ROOT_DOMAIN: z.string().min(1),
    DATABASE_APP_URL: z.url(),
    DATABASE_PLATFORM_URL: z.url(),
    REDIS_URL: z.url(),
    /** Uploaded images. Any storage that speaks S3 works. */
    STORAGE_URL: z.url(),
    STORAGE_BUCKET: z.string().min(1),
    STORAGE_ACCESS_KEY: z.string().min(1),
    STORAGE_SECRET_KEY: z.string().min(1),
    DEMO_PAYMENTS: z.stringbool().default(false),
    SHOW_LOGIN_CODES: z.stringbool().default(false),
  })
  .refine((settings) => settings.APP_ENV !== "production" || !settings.DEMO_PAYMENTS, {
    path: ["DEMO_PAYMENTS"],
    message: "must be off in production, or anyone could get a ticket without paying",
  })
  .refine((settings) => settings.APP_ENV !== "production" || !settings.SHOW_LOGIN_CODES, {
    path: ["SHOW_LOGIN_CODES"],
    message: "must be off in production, or anyone could log in as someone else",
  });

export type Env = z.infer<typeof envSchema>;

/** Other classes receive the settings with @Inject(ENV). */
export const ENV = Symbol("ENV");

/** Throws a readable list of problems. It names each setting but never prints its value. */
export function readEnv(variables: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(variables);
  if (result.success) return result.data;

  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join(".")}: ${issue.message}`,
  );
  throw new Error(`The API cannot start with these settings:\n${problems.join("\n")}`);
}
