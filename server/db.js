import { readFile } from "node:fs/promises";
import pg from "pg";
const connectionString = process.env.DATABASE_URL;
if (
  !connectionString &&
  (process.env.RENDER || process.env.NODE_ENV === "production")
)
  throw Error("Set DATABASE_URL for deployment");
export const db = connectionString
  ? new pg.Pool({ connectionString })
  : new (await import("@electric-sql/pglite")).PGlite(
      process.env.EMBER_MEMORY ? undefined : "./.ember-db",
    );
const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
if (connectionString) await db.query(schema);
else await db.exec(schema);
export async function rows(sql, params = []) {
  return (await db.query(sql, params)).rows;
}
if (process.env.PROMOTE_EMAIL) {
  const updated = await rows(
    "UPDATE users SET role='admin' WHERE email=$1 RETURNING id",
    [process.env.PROMOTE_EMAIL.trim().toLowerCase()],
  );
  if (!updated.length)
    throw Error("Register this account first, then restart with PROMOTE_EMAIL");
  console.log("Promoted account", updated[0].id);
}
