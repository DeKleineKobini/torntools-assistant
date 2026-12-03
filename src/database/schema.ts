import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guildSettings = sqliteTable("guild_settings", {
    guildId: text("guild_id").primaryKey(),
    bugChannelId: text("bug_channel_id"),
});

export const schema = { guildSettings };

/**
 * Declared here rather than next to the client so tests can build a database without loading
 * `src/config.ts`, which refuses to import without a Discord token.
 */
export type Database = BunSQLiteDatabase<typeof schema>;
