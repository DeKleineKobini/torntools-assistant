import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guildSettings = sqliteTable("guild_settings", {
    guildId: text("guild_id").primaryKey(),
    bugChannelId: text("bug_channel_id"),
});

export const extensionStatus = sqliteTable(
    "extension_status",
    {
        version: text("version").notNull(),
        store: text("store").notNull(),
        status: text("status").notNull(),
        info: text("info"),
        changedBy: text("changed_by"),
        changedAt: integer("changed_at"),
        lastCheckedAt: integer("last_checked_at"),
        lastCheckFailed: integer("last_check_failed", { mode: "boolean" }),
    },
    (table) => [primaryKey({ columns: [table.version, table.store] })],
);

export const extensionStatusMessages = sqliteTable("extension_status_messages", {
    version: text("version").primaryKey(),
    channelId: text("channel_id").notNull(),
    messageId: text("message_id").notNull(),
});

export const schema = { guildSettings, extensionStatus, extensionStatusMessages };

/**
 * Declared here rather than next to the client so tests can build a database without loading
 * `src/config.ts`, which refuses to import without a Discord token.
 */
export type Database = BunSQLiteDatabase<typeof schema>;
