import { SapphireClient } from "@sapphire/framework";
import { GatewayIntentBits } from "discord.js";
import { DISCORD_TOKEN } from "./config";
import { assertDatabaseReady } from "./database/client";
import { startStatusPolling } from "./features/extension-status/service";

async function main(): Promise<void> {
    assertDatabaseReady();

    const client = new SapphireClient({
        intents: [GatewayIntentBits.Guilds],
        baseUserDirectory: __dirname,
        loadMessageCommandListeners: false,
    });

    await client.login(DISCORD_TOKEN);
    startStatusPolling(client);
}

main().catch((error) => {
    console.error("Failed to start:", error);
    process.exit(1);
});
