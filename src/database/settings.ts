import { eq } from "drizzle-orm";
import { guildSettings, type Database } from "./schema";

export function getBugChannel(db: Database, guildId: string): string | null {
    const row = db
        .select({ bugChannelId: guildSettings.bugChannelId })
        .from(guildSettings)
        .where(eq(guildSettings.guildId, guildId))
        .get();

    return row?.bugChannelId ?? null;
}

export function setBugChannel(db: Database, guildId: string, channelId: string): void {
    db.insert(guildSettings)
        .values({ guildId, bugChannelId: channelId })
        .onConflictDoUpdate({ target: guildSettings.guildId, set: { bugChannelId: channelId } })
        .run();
}
