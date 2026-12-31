import "reflect-metadata";
import { ConsoleLogger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "@/app.module.js";
import { type Env, readEnv } from "@/config/env.js";

async function startApi(env: Env): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({ json: env.APP_ENV !== "development" }),
  });

  // Rate limits need the visitor's real address. Only our own proxy, on a private
  // network, is believed about it. Anyone else could simply make one up.
  app.set("trust proxy", ["loopback", "linklocal", "uniquelocal"]);
  app.use(helmet());
  app.use(cookieParser());
  app.setGlobalPrefix("api");
  // Finish requests already in progress when a new version replaces this one.
  app.enableShutdownHooks();

  await app.listen(env.PORT, env.HOST);
}

try {
  await startApi(readEnv(process.env));
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
  process.exit(1);
}
