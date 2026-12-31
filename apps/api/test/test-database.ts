import { Client } from "pg";
import { runMigrations } from "@/database/run-migrations.js";

const SERVER = "127.0.0.1:5440";
const NAME = "occasio_test";

/** Tests use a database of their own, so they never touch development data. */
export const TEST_DATABASE = {
  appUrl: `postgres://occasio_app:app-dev-password@${SERVER}/${NAME}`,
  platformUrl: `postgres://occasio_platform:platform-dev-password@${SERVER}/${NAME}`,
  ownerUrl: `postgres://occasio_owner:owner-dev-password@${SERVER}/${NAME}`,
};

/** Runs once before all tests: starts from an empty database, then applies every migration. */
export default async function prepareTestDatabase(): Promise<void> {
  const server = new Client(`postgres://postgres:postgres-dev-password@${SERVER}/postgres`);
  await server.connect();
  await server.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`);
  await server.query(`CREATE DATABASE ${NAME} OWNER occasio_owner`);
  await server.end();
  await runMigrations(TEST_DATABASE.ownerUrl);
}
