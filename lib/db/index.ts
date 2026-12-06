import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// One connection pool per process (survives dev hot reloads). prepare:false is required by Supabase's transaction pooler.
const g = globalThis as unknown as { __pg?: ReturnType<typeof postgres> };
const client = (g.__pg ??= postgres(process.env.DATABASE_URL!, { prepare: false }));

/** Superuser connection: bypasses RLS. Server-only, and only for work no host session can do (guest RSVP writes). */
export const db = drizzle({ client, schema });

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Runs fn as the signed-in host with Postgres RLS enforced, so a query bug can't cross hosts.
 * `userId` must come from a verified session (supabase.auth.getUser), never from request input.
 */
export function asHost<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const claims = JSON.stringify({ sub: userId, role: "authenticated" });
    await tx.execute(sql`select set_config('request.jwt.claims', ${claims}, true), set_config('request.jwt.claim.sub', ${userId}, true)`);
    await tx.execute(sql`set local role authenticated`);
    return fn(tx);
  });
}
