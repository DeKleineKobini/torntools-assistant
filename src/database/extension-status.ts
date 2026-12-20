import { and, eq, isNull, lt, or } from "drizzle-orm";
import { STORES, type Status, type Store } from "../features/extension-status/stores";
import { extensionStatus, extensionStatusMessages, type Database } from "./schema";

export interface StatusRow {
    version: string;
    store: Store;
    status: Status;
    info: string | null;
    changedBy: string | null;
    changedAt: number | null;
    lastCheckedAt: number | null;
    lastCheckFailed: boolean | null;
}

export interface TrackedMessage {
    channelId: string;
    messageId: string;
}

export function ensureVersion(db: Database, version: string): void {
    for (const store of STORES) {
        db.insert(extensionStatus)
            .values({ version, store, status: "awaiting" })
            .onConflictDoNothing()
            .run();
    }
}

export function getVersionRows(db: Database, version: string): StatusRow[] {
    const rows = db
        .select()
        .from(extensionStatus)
        .where(eq(extensionStatus.version, version))
        .all();

    return STORES.map((store) => rows.find((row) => row.store === store)).filter(
        (row): row is StatusRow => row !== undefined,
    );
}

export function getTrackedMessage(db: Database, version: string): TrackedMessage | null {
    const row = db
        .select({
            channelId: extensionStatusMessages.channelId,
            messageId: extensionStatusMessages.messageId,
        })
        .from(extensionStatusMessages)
        .where(eq(extensionStatusMessages.version, version))
        .get();

    return row ?? null;
}

export function listTrackedVersions(db: Database): string[] {
    return db
        .select({ version: extensionStatusMessages.version })
        .from(extensionStatusMessages)
        .all()
        .map((row) => row.version);
}

export function deleteTrackedMessage(db: Database, version: string): void {
    db.delete(extensionStatusMessages).where(eq(extensionStatusMessages.version, version)).run();
}

export function saveTrackedMessage(
    db: Database,
    version: string,
    channelId: string,
    messageId: string,
): void {
    db.insert(extensionStatusMessages)
        .values({ version, channelId, messageId })
        .onConflictDoUpdate({
            target: extensionStatusMessages.version,
            set: { channelId, messageId },
        })
        .run();
}

export function applyCheckResult(
    db: Database,
    version: string,
    store: Store,
    result: "live" | "not_live" | "failed",
    now: number,
): void {
    db.update(extensionStatus)
        .set({
            status: result === "live" ? "live" : "awaiting",
            lastCheckedAt: now,
            lastCheckFailed: result === "failed",
        })
        .where(
            and(
                eq(extensionStatus.version, version),
                eq(extensionStatus.store, store),
                eq(extensionStatus.status, "awaiting"),
            ),
        )
        .run();
}

export function setStoreStatus(
    db: Database,
    version: string,
    store: Store,
    status: Status,
    info: string | null,
    changedBy: string,
    now: number,
): void {
    db.update(extensionStatus)
        .set({ status, info, changedBy, changedAt: now })
        .where(and(eq(extensionStatus.version, version), eq(extensionStatus.store, store)))
        .run();
}

/** Awaiting rows, optionally only those never checked or checked before `cutoff`. */
export function getAwaitingRows(db: Database, cutoff?: number): StatusRow[] {
    const awaiting = eq(extensionStatus.status, "awaiting");
    const where =
        cutoff === undefined
            ? awaiting
            : and(
                  awaiting,
                  or(
                      isNull(extensionStatus.lastCheckedAt),
                      lt(extensionStatus.lastCheckedAt, cutoff),
                  ),
              );

    return db.select().from(extensionStatus).where(where).all() as StatusRow[];
}
