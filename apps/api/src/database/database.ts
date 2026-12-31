import { Inject, Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { ENV, type Env } from "@/config/env.js";

export type Transaction = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];
type Work<Result> = (transaction: Transaction) => Promise<Result>;

/**
 * The only door to the database. Every query must first say who it works for, and
 * there is deliberately no way to run one without choosing.
 */
@Injectable()
export class Database implements OnApplicationShutdown {
  private readonly appPool: Pool;
  private readonly platformPool: Pool;

  constructor(@Inject(ENV) env: Env) {
    this.appPool = new Pool({ connectionString: env.DATABASE_APP_URL });
    this.platformPool = new Pool({ connectionString: env.DATABASE_PLATFORM_URL });
  }

  /** For guests and staff. The database hides every other organization's rows. */
  forOrganization<Result>(organizationId: string, work: Work<Result>): Promise<Result> {
    return drizzle(this.appPool).transaction(async (transaction) => {
      // "true" limits the setting to this transaction. Connections are shared, so
      // without it the next request could inherit this organization's access.
      await transaction.execute(
        sql`select set_config('app.organization_id', ${organizationId}, true)`,
      );
      return work(transaction);
    });
  }

  /** Returns null for an unknown slug and for a suspended organization alike. */
  async findActiveOrganizationId(slug: string): Promise<string | null> {
    const result = await drizzle(this.appPool).execute<{ id: string | null }>(
      sql`select find_active_organization_id(${slug}) as id`,
    );
    return result.rows[0]?.id ?? null;
  }

  /** For the master admin only. Reaches every organization. */
  forPlatform<Result>(work: Work<Result>): Promise<Result> {
    return drizzle(this.platformPool).transaction(work);
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all([this.appPool.end(), this.platformPool.end()]);
  }
}
