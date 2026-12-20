import { Cron } from "croner";
import type { EmbedBuilder, Message } from "discord.js";
import { db } from "../../database/client";
import {
    applyCheckResult,
    deleteTrackedMessage as deleteTrackedMessageRow,
    getAwaitingRows,
    getTrackedMessage,
    getVersionRows,
    saveTrackedMessage,
    type StatusRow,
    type TrackedMessage,
} from "../../database/extension-status";
import { buildStatusEmbed } from "./embed";
import { isVersionLive } from "./stores";

const POLL_INTERVAL_MS = 30 * 60 * 1000;
const UNKNOWN_MESSAGE = 10008;

export interface StatusClient {
    channels: { fetch(id: string): Promise<unknown> };
}

interface SendableChannel {
    id: string;
    send(options: { embeds: EmbedBuilder[] }): Promise<Message>;
    messages: { fetch(id: string): Promise<Message> };
}

function isSendableChannel(channel: unknown): channel is SendableChannel {
    const candidate = channel as {
        isTextBased?: () => boolean;
        isDMBased?: () => boolean;
        send?: unknown;
        messages?: unknown;
    };
    return (
        candidate?.isTextBased?.() === true &&
        candidate.isDMBased?.() === false &&
        typeof candidate.send === "function" &&
        candidate.messages !== undefined
    );
}

/** Checks the given awaiting rows against the stores and applies the results. Returns changed versions. */
export async function checkAwaitingRows(rows: StatusRow[]): Promise<string[]> {
    const changed = new Set<string>();

    for (const row of rows) {
        let result: "live" | "not_live" | "failed";
        try {
            result = (await isVersionLive(row.store, row.version)) ? "live" : "not_live";
        } catch (error) {
            console.error(`Failed to check ${row.store} for v${row.version}:`, error);
            result = "failed";
        }

        applyCheckResult(db, row.version, row.store, result, Date.now());

        const nextStatus = result === "live" ? "live" : "awaiting";
        if (nextStatus !== row.status || (result === "failed") !== Boolean(row.lastCheckFailed)) {
            changed.add(row.version);
        }
    }

    return [...changed];
}

export async function trackedMessageExists(
    client: StatusClient,
    tracked: TrackedMessage,
): Promise<boolean> {
    try {
        const channel = await client.channels.fetch(tracked.channelId);
        if (!isSendableChannel(channel)) return false;

        await channel.messages.fetch(tracked.messageId);
        return true;
    } catch {
        return false;
    }
}

export async function sendTrackedMessage(version: string, channel: unknown): Promise<boolean> {
    if (!isSendableChannel(channel)) return false;

    const embed = buildStatusEmbed(version, getVersionRows(db, version));
    const message = await channel.send({ embeds: [embed] });
    saveTrackedMessage(db, version, channel.id, message.id);
    return true;
}

function isUnknownMessage(error: unknown): boolean {
    return (error as { code?: number }).code === UNKNOWN_MESSAGE;
}

/** Edits the tracked status message for a version, reposting it if the message was deleted. */
export async function refreshTrackedMessage(client: StatusClient, version: string): Promise<void> {
    const tracked = getTrackedMessage(db, version);
    if (!tracked) return;

    let channel: unknown;
    try {
        channel = await client.channels.fetch(tracked.channelId);
    } catch (error) {
        console.error(`Tracked channel for v${version} is unreachable:`, error);
        return;
    }
    if (!isSendableChannel(channel)) return;

    const embed = buildStatusEmbed(version, getVersionRows(db, version));
    let message: Message | null = null;
    try {
        message = await channel.messages.fetch(tracked.messageId);
    } catch (error) {
        if (!isUnknownMessage(error)) {
            console.error(`Failed to fetch status message for v${version}:`, error);
            return;
        }
    }

    if (message) {
        try {
            await message.edit({ embeds: [embed] });
            return;
        } catch (error) {
            if (!isUnknownMessage(error)) {
                console.error(`Failed to edit status message for v${version}:`, error);
                return;
            }
        }
    }

    try {
        const reposted = await channel.send({ embeds: [embed] });
        saveTrackedMessage(db, version, channel.id, reposted.id);
    } catch (error) {
        console.error(`Failed to repost status message for v${version}:`, error);
    }
}

export async function deleteTrackedMessage(
    client: StatusClient,
    version: string,
): Promise<boolean> {
    const tracked = getTrackedMessage(db, version);
    if (!tracked) return false;

    try {
        const channel = await client.channels.fetch(tracked.channelId);
        if (isSendableChannel(channel)) {
            const message = await channel.messages.fetch(tracked.messageId);
            await message.delete();
        }
    } catch (error) {
        if (!isUnknownMessage(error)) {
            console.error(`Failed to delete status message for v${version}:`, error);
        }
    }

    deleteTrackedMessageRow(db, version);
    return true;
}

async function pollAwaiting(client: StatusClient, cutoff?: number): Promise<void> {
    try {
        const rows = getAwaitingRows(db, cutoff);
        if (rows.length === 0) return;

        const changedVersions = await checkAwaitingRows(rows);
        for (const version of changedVersions) {
            await refreshTrackedMessage(client, version);
        }
    } catch (error) {
        console.error("Extension status poll failed:", error);
    }
}

/** Polls awaiting stores every :00 and :30 UTC, with a catch-up pass on startup. */
export function startStatusPolling(client: StatusClient): void {
    void pollAwaiting(client, Date.now() - POLL_INTERVAL_MS);

    new Cron("0,30 * * * *", { timezone: "UTC" }, () => void pollAwaiting(client));
}
