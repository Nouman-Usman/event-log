// Applies supabase/migrations/*.sql in order, once each, recording them in app_migrations.
//   npm run db:migrate     apply anything new
//   npm run db:baseline    mark every file as applied WITHOUT running it (for a database already migrated by hand)
import { readFile, readdir } from "node:fs/promises";
import postgres from "postgres";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1, onnotice: () => {} });
const baseline = process.argv.includes("--baseline");

try {
  await sql`create table if not exists app_migrations (name text primary key, applied_at timestamptz not null default now())`;
  await sql`alter table app_migrations enable row level security`;   // public schema is exposed over the API: keep it private
  await sql`revoke all on app_migrations from anon, authenticated`;

  const done = new Set((await sql`select name from app_migrations`).map((r) => r.name));
  const files = (await readdir("supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
  let n = 0;
  for (const f of files) {
    if (done.has(f)) continue;
    if (baseline) {
      await sql`insert into app_migrations (name) values (${f})`;
      console.log("baselined", f);
    } else {
      const text = await readFile(`supabase/migrations/${f}`, "utf8");
      await sql.begin(async (tx) => { await tx.unsafe(text); await tx`insert into app_migrations (name) values (${f})`; });
      console.log("applied  ", f);
    }
    n++;
  }
  console.log(n ? `${n} migration(s) ${baseline ? "baselined" : "applied"}.` : "Database is up to date.");
} finally {
  await sql.end();
}
