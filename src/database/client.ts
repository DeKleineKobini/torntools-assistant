import { Database as SQLite } from "bun:sqlite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DATABASE_PATH } from "./path";
import { schema } from "./schema";

mkdirSync(dirname(DATABASE_PATH), { recursive: true });

export const db = drizzle(new SQLite(DATABASE_PATH, { create: true }), { schema });

/** Fails at startup when migrations were never applied, instead of every command failing later. */
export function assertDatabaseReady(): void {
    try {
        db.get(sql`select 1 from ${schema.guildSettings} limit 1`);
    } catch (error) {
        throw new Error("Database is not migrated. Run `bun run db:migrate` first.", {
            cause: error,
        });
    }
}
