import { Command, CommandOptionsRunTypeEnum } from "@sapphire/framework";
import { EmbedBuilder } from "discord.js";

const FULL_OPTION_NAME = "full";

/** Pure builder so the guide content lives in exactly one place. */
function buildDataDumpEmbed({ full }: { full: boolean }): EmbedBuilder {
    return new EmbedBuilder()
        .setColor("#00a500")
        .setTitle(":card_index_dividers: How to do a full data dump")
        .setDescription(
            "A developer asked you for your TornTools data. The official guide is in the [FAQ](https://github.com/Mephiles/torntools_extension/wiki/FAQ#one-of-the-developers-asks-me-to-do-a-full-data-dump-how-can-i-do-that).",
        )
        .addFields(
            {
                name: ":one: Open the TornTools settings",
                value: "Open the TornTools popup and go to the settings page. Do **NOT** use the settings link in the sidebar!",
            },
            {
                name: ":two: Open the devtools console",
                value: "Press `F12` and switch to the **Console** tab.",
            },
            {
                name: ":three: Run this command in the console tab",
                value: [
                    "```js",
                    full ? "DebugFunctions.fullDataDump(false)" : "DebugFunctions.fullDataDump()",
                    "```",
                ].join("\n"),
            },
            {
                name: ":four: Download and share the file",
                value: "`torntools-full-data-dump.json` downloads automatically. If it doesn't, go back to the settings page and finish the download process there. Then attach the file where the developer asked for it.",
            },
        )
        .setFooter({
            text: "API keys are redacted automatically but it still contains other data you don't want public. Only share the file with a TornTools developer.",
        });
}

export class DataDumpCommand extends Command {
    public constructor(context: Command.LoaderContext, options: Command.Options) {
        super(context, {
            ...options,
            name: "data-dump",
            description: "Shows how to make a full data dump for a TornTools developer",
            runIn: CommandOptionsRunTypeEnum.GuildAny,
        });
    }

    public override registerApplicationCommands(registry: Command.Registry) {
        registry.registerChatInputCommand((builder) =>
            builder
                .setName(this.name)
                .setDescription(this.description)
                .setDefaultMemberPermissions(null)
                .addBooleanOption((option) =>
                    option
                        .setName(FULL_OPTION_NAME)
                        .setDescription(
                            "Show the unreduced variant, DebugFunctions.fullDataDump(false)",
                        )
                        .setRequired(false),
                ),
        );
    }

    public async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
        const full = interaction.options.getBoolean(FULL_OPTION_NAME) ?? false;

        await interaction.reply({ embeds: [buildDataDumpEmbed({ full })] });
    }
}
