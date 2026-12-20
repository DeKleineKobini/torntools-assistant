import { expect, test } from "bun:test";
import { Database as SQLite } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { schema } from "../src/database/schema";
import {
    applyCheckResult,
    ensureVersion,
    getAwaitingRows,
    getTrackedMessage,
    getVersionRows,
    saveTrackedMessage,
    setStoreStatus,
} from "../src/database/extension-status";
import { buildStatusEmbed } from "../src/features/extension-status/embed";
import { parseChromeVersion } from "../src/features/extension-status/stores";

const sqlite = new SQLite(":memory:");
const db = drizzle(sqlite, { schema });
migrate(db, { migrationsFolder: "drizzle" });

test("first view creates all stores as awaiting approval", () => {
    ensureVersion(db, "1.0.0");

    expect(getVersionRows(db, "1.0.0").map((row) => row.status)).toEqual([
        "awaiting",
        "awaiting",
        "awaiting",
    ]);
});

test("a live check only updates awaiting stores", () => {
    ensureVersion(db, "1.1.0");
    setStoreStatus(db, "1.1.0", "chrome", "cancelled", "rejected", "user-1", 100);

    applyCheckResult(db, "1.1.0", "firefox", "live", 200);
    applyCheckResult(db, "1.1.0", "chrome", "live", 200);

    const rows = getVersionRows(db, "1.1.0");
    expect(rows.find((row) => row.store === "firefox")).toMatchObject({
        status: "live",
        lastCheckedAt: 200,
        lastCheckFailed: false,
    });
    expect(rows.find((row) => row.store === "chrome")).toMatchObject({
        status: "cancelled",
        info: "rejected",
        lastCheckedAt: null,
    });
});

test("failed checks keep awaiting and are recorded", () => {
    ensureVersion(db, "1.2.0");
    applyCheckResult(db, "1.2.0", "edge", "failed", 300);

    expect(getVersionRows(db, "1.2.0").find((row) => row.store === "edge")).toMatchObject({
        status: "awaiting",
        lastCheckFailed: true,
        lastCheckedAt: 300,
    });
});

test("resetting to awaiting clears the note", () => {
    ensureVersion(db, "1.3.0");
    setStoreStatus(db, "1.3.0", "edge", "on_hold", "waiting on fix", "user-1", 100);
    setStoreStatus(db, "1.3.0", "edge", "awaiting", null, "user-1", 200);

    expect(getVersionRows(db, "1.3.0").find((row) => row.store === "edge")).toMatchObject({
        status: "awaiting",
        info: null,
    });
});

test("awaiting rows can be filtered by last check age", () => {
    ensureVersion(db, "1.4.0");
    applyCheckResult(db, "1.4.0", "chrome", "not_live", 1000);

    const overdue = getAwaitingRows(db, 1500).map((row) => `${row.version}:${row.store}`);
    expect(overdue).toContain("1.4.0:chrome");
    expect(getAwaitingRows(db, 500).map((row) => `${row.version}:${row.store}`)).not.toContain(
        "1.4.0:chrome",
    );
});

test("tracked messages are saved and overwritten", () => {
    expect(getTrackedMessage(db, "2.0.0")).toBeNull();
    saveTrackedMessage(db, "2.0.0", "channel-1", "message-1");
    saveTrackedMessage(db, "2.0.0", "channel-2", "message-2");

    expect(getTrackedMessage(db, "2.0.0")).toEqual({
        channelId: "channel-2",
        messageId: "message-2",
    });
});

test("the embed shows manual notes only for cancelled and on hold", () => {
    ensureVersion(db, "3.0.0");
    setStoreStatus(db, "3.0.0", "chrome", "on_hold", "waiting on review", "user-1", 100);
    setStoreStatus(db, "3.0.0", "firefox", "cancelled", "duplicate upload", "user-2", 200);
    applyCheckResult(db, "3.0.0", "edge", "failed", 300);

    const embed = buildStatusEmbed("3.0.0", getVersionRows(db, "3.0.0")).toJSON();
    const fields = embed.fields ?? [];

    expect(fields.find((field) => field.name === "Chrome Web Store")?.value).toContain(
        "waiting on review",
    );
    expect(fields.find((field) => field.name === "Firefox Add-ons")?.value).toContain(
        "duplicate upload",
    );
    expect(fields.find((field) => field.name === "Microsoft Edge Add-ons")?.value).toContain(
        "Last check failed",
    );
    expect(embed.footer?.text).toContain("Last checked");
    expect(embed.footer?.text).not.toContain("<t:");
});

test("chrome listing version is parsed from manifest JSON or the version row", () => {
    expect(parseChromeVersion('{"name":"TornTools","version":"9.5.0"}')).toBe("9.5.0");
    expect(parseChromeVersion('<div>Version</div><div class="x">9.5.0</div>')).toBe("9.5.0");
    expect(parseChromeVersion("<html></html>")).toBeNull();
});
