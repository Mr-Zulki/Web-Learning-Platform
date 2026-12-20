import { eq, sql } from "drizzle-orm";
import { isValidPlan, type Plan } from "@codecraft/shared";
import { pathToFileURL } from "node:url";
import { closeDb, initDb, profiles, type AppDatabase } from "../db/index.js";
import { env } from "../config/env.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface AdminSetPlanArgs {
  readonly target: string;
  readonly targetType: "id" | "email";
  readonly plan: Plan;
}

export interface AdminSetPlanResult {
  readonly id: string;
  readonly email: string;
  readonly previousPlan: Plan;
  readonly plan: Plan;
  readonly updatedAt: string;
}

export function parseAdminSetPlanArgs(argv: readonly string[]): AdminSetPlanArgs {
  const [rawTarget, rawPlan] = argv;
  const target = rawTarget?.trim() ?? "";
  const normalizedPlan = rawPlan?.trim().toLowerCase() ?? "";

  if (!target || !isValidPlan(normalizedPlan)) {
    throw new Error(
      "Usage: npm run admin:set-plan -w @codecraft/api -- <email|user-uuid> <free|pro>"
    );
  }

  if (UUID_PATTERN.test(target)) {
    return { target: target.toLowerCase(), targetType: "id", plan: normalizedPlan };
  }

  const normalizedEmail = target.toLowerCase();
  if (EMAIL_PATTERN.test(normalizedEmail)) {
    return { target: normalizedEmail, targetType: "email", plan: normalizedPlan };
  }

  throw new Error(
    "Invalid user target. Supply either a user UUID or a valid email address."
  );
}

/**
 * Server-side admin helper to grant or revoke Pro access directly in PostgreSQL.
 *
 * Intentionally NOT exposed as an HTTP route so clients cannot escalate plans.
 */
export async function adminSetUserPlan(
  db: AppDatabase,
  args: AdminSetPlanArgs
): Promise<AdminSetPlanResult> {
  const whereClause =
    args.targetType === "id"
      ? eq(profiles.id, args.target)
      : sql`lower(${profiles.email}) = ${args.target}`;

  const existing = await db
    .select({ id: profiles.id, email: profiles.email, plan: profiles.plan })
    .from(profiles)
    .where(whereClause)
    .limit(1);

  if (existing.length === 0) {
    throw new Error(`No profile found for ${args.targetType} "${args.target}".`);
  }

  const current = existing[0];
  const now = new Date().toISOString();

  await db
    .update(profiles)
    .set({ plan: args.plan, updatedAt: now })
    .where(eq(profiles.id, current.id));

  return {
    id: current.id,
    email: current.email,
    previousPlan: current.plan as Plan,
    plan: args.plan,
    updatedAt: now
  };
}

async function runCli(): Promise<void> {
  const args = parseAdminSetPlanArgs(process.argv.slice(2));
  const databaseUrl = env.DIRECT_DATABASE_URL || env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "Missing DIRECT_DATABASE_URL or DATABASE_URL. Configure database credentials on the admin environment first."
    );
  }

  const { db } = initDb({ databaseUrl, max: 1 });
  try {
    const result = await adminSetUserPlan(db, args);
    console.log(
      JSON.stringify(
        {
          ok: true,
          id: result.id,
          email: result.email,
          previousPlan: result.previousPlan,
          plan: result.plan,
          updatedAt: result.updatedAt
        },
        null,
        2
      )
    );
  } finally {
    await closeDb();
  }
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  runCli().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[admin:set-plan] ${message}`);
    process.exit(1);
  });
}
