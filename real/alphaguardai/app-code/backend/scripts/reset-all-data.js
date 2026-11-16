// DANGER: wipes ALL AlphaGuard user data (parents, children, tasks, locations, messages, ...) from the database in DATABASE_URL.
// ONLY tables created by backend/migrations/*.sql are touched (the database may be shared with other apps: their tables are
// left alone). Keeps the schema and the migration bookkeeping (_migrations, app_version). Cannot be undone.
//
//   Dry run (default, deletes nothing, shows row counts):
//     DATABASE_URL=postgres://... PGSSL=1 node scripts/reset-all-data.js
//   Real wipe:
//     DATABASE_URL=postgres://... PGSSL=1 node scripts/reset-all-data.js --confirm
//
// The backend keeps a cache of the database in memory: RESTART the Render service after the wipe.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const KEEP = new Set(['_migrations', 'app_version']);
// The allow-list: every table named in a CREATE TABLE of our own migrations.
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const OURS = new Set();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql'))) {
  for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/CREATE TABLE(?: IF NOT EXISTS)?\s+"?([A-Za-z0-9_]+)"?/gi)) OURS.add(m[1]);
}
const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is required.'); process.exit(1); }

const confirm = process.argv.includes('--confirm');
const pool = new pg.Pool({ connectionString: url, ssl: process.env.PGSSL ? { rejectUnauthorized: false } : undefined });
const host = new URL(url).host;

try {
  const { rows } = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename");
  const present = rows.map((r) => r.tablename);
  const tables = present.filter((t) => OURS.has(t) && !KEEP.has(t));
  const others = present.filter((t) => !OURS.has(t));
  console.log(`Database host: ${host}`);
  console.log(`Tables NOT touched (not AlphaGuard): ${others.length}${others.length ? ' -> ' + others.join(', ') : ''}`);
  let total = 0;
  for (const t of tables) {
    const n = Number((await pool.query(`SELECT count(*) FROM "${t}"`)).rows[0].count);
    total += n;
    if (n) console.log(`  ${t}: ${n} rows`);
  }
  console.log(`AlphaGuard tables to empty: ${tables.length}, rows in them: ${total}`);
  if (!confirm) {
    console.log('\nDRY RUN: nothing deleted. Run again with --confirm to wipe all of the above.');
  } else {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`TRUNCATE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY`);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    const left = Number((await pool.query('SELECT count(*) FROM parents')).rows[0].count);
    console.log(`\nWiped. Parent accounts left: ${left}. Now RESTART the Render service so its memory cache clears.`);
  }
} catch (e) {
  console.error('Failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
