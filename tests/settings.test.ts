import { expect, test } from "bun:test";
import { Database as SQLite } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { schema } from "../src/database/schema";
import { getBugChannel, setBugChannel } from "../src/database/settings";

// Migrates a throwaway in-memory database, so the real generated SQL is exercised too.
const sqlite = new SQLite(":memory:");
const db = drizzle(sqlite, { schema });
migrate(db, { migrationsFolder: "drizzle" });

test("an unset guild has no bug channel", () => {
    expect(getBugChannel(db, "guild-a")).toBeNull();
});

test("a saved bug channel is read back", () => {
    setBugChannel(db, "guild-a", "channel-1");

    expect(getBugChannel(db, "guild-a")).toBe("channel-1");
});

test("settings are per guild", () => {
    expect(getBugChannel(db, "guild-b")).toBeNull();
});

test("saving again overwrites the previous channel", () => {
    setBugChannel(db, "guild-b", "channel-2");
    setBugChannel(db, "guild-b", "channel-3");

    expect(getBugChannel(db, "guild-b")).toBe("channel-3");
    expect(sqlite.query("select count(*) as count from guild_settings").get()).toEqual({
        count: 2,
    });
});
