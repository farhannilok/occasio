import { Redis } from "ioredis";
import { Client } from "pg";
import { readEnv } from "@/config/env.js";
import { runMigrations } from "@/database/run-migrations.js";

const SERVER = "127.0.0.1:5440";
const NAME = "occasio_test";

/** Tests use a database of their own, so they never touch development data. */
export const TEST_DATABASE = {
  appUrl: `postgres://occasio_app:app-dev-password@${SERVER}/${NAME}`,
  platformUrl: `postgres://occasio_platform:platform-dev-password@${SERVER}/${NAME}`,
  ownerUrl: `postgres://occasio_owner:owner-dev-password@${SERVER}/${NAME}`,
};

/** Redis numbers its databases. Development uses 0 and tests use 1. */
export const TEST_REDIS_URL = "redis://127.0.0.1:6390/1";

/** Tests keep their images in a bucket of their own. */
export const TEST_STORAGE = {
  STORAGE_URL: "http://127.0.0.1:9100",
  STORAGE_BUCKET: "occasio-test",
  STORAGE_ACCESS_KEY: "occasio-dev",
  STORAGE_SECRET_KEY: "storage-dev-password",
};

/** Settings for using the API's own classes directly in a test. */
export const TEST_ENV = readEnv({
  APP_ENV: "development",
  ROOT_DOMAIN: "localhost",
  DATABASE_APP_URL: TEST_DATABASE.appUrl,
  DATABASE_PLATFORM_URL: TEST_DATABASE.platformUrl,
  REDIS_URL: TEST_REDIS_URL,
  ...TEST_STORAGE,
});

/** Runs once before all tests: starts from empty databases, then applies every migration. */
export default async function prepareTestDatabases(): Promise<void> {
  const server = new Client(`postgres://postgres:postgres-dev-password@${SERVER}/postgres`);
  await server.connect();
  await server.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`);
  await server.query(`CREATE DATABASE ${NAME} OWNER occasio_owner`);
  await server.end();
  await runMigrations(TEST_DATABASE.ownerUrl);

  const redis = new Redis(TEST_REDIS_URL);
  await redis.flushdb();
  redis.disconnect();
}
