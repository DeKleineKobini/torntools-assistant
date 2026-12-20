import { EmbedBuilder, type HexColorString } from "discord.js";
import type { StatusRow } from "../../database/extension-status";
import { STATUS_EMOJIS, STATUS_LABELS, STORE_LABELS } from "./stores";

function unix(ms: number): number {
    return Math.floor(ms / 1000);
}

function pickColor(rows: StatusRow[]): HexColorString {
    if (rows.every((row) => row.status === "live")) return "#00a500";
    if (rows.some((row) => row.status === "cancelled")) return "#ed4245";
    if (rows.some((row) => row.status === "on_hold")) return "#e67e22";
    return "#f0b232";
}

export function buildStatusEmbed(version: string, rows: StatusRow[]): EmbedBuilder {
    const embed = new EmbedBuilder()
        .setColor(pickColor(rows))
        .setTitle(`Extension upload status — v${version}`);

    for (const row of rows) {
        const lines = [`${STATUS_EMOJIS[row.status]} **${STATUS_LABELS[row.status]}**`];

        if (row.status === "cancelled" || row.status === "on_hold") {
            if (row.info) lines.push(row.info);
            if (row.changedBy && row.changedAt) {
                lines.push(`-# Set by <@${row.changedBy}> · <t:${unix(row.changedAt)}:R>`);
            }
        }
        if (row.lastCheckFailed) lines.push(":warning: Last check failed");

        embed.addFields({ name: STORE_LABELS[row.store], value: lines.join("\n") });
    }

    const checkedAt = rows.reduce<number | null>(
        (latest, row) =>
            row.lastCheckedAt !== null && (latest === null || row.lastCheckedAt > latest)
                ? row.lastCheckedAt
                : latest,
        null,
    );
    embed.setFooter({
        text: checkedAt
            ? `Last checked ${new Date(checkedAt).toISOString().slice(0, 16).replace("T", " ")} UTC`
            : "Never checked",
    });

    return embed;
}
