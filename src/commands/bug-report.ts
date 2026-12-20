import { Command, CommandOptionsRunTypeEnum } from "@sapphire/framework";
import { EmbedBuilder } from "discord.js";
import { db } from "../database/client";
import { getBugChannel } from "../database/settings";

/** Pure builder so the checklist content lives in exactly one place. */
function buildBugReportEmbed(bugChannelId: string | null): EmbedBuilder {
    const description = bugChannelId
        ? `To help us find and fix your issue, please include all of this and post it in <#${bugChannelId}>:`
        : "To help us find and fix your issue, please include all of this:";

    return new EmbedBuilder()
        .setColor("#00a500")
        .setTitle(":clipboard: How to report a bug")
        .setDescription(description)
        .addFields(
            {
                name: "Description of the problem",
                value: "What's going wrong, and what you expected to happen. A screenshot alone doesn't tell us what's wrong.",
            },
            { name: "Screenshots", value: "Show us what you're seeing." },
            { name: "TornTools Version", value: "What version of TornTools are you using?" },
            {
                name: "Feature Manager errors",
                value: "Include any errors the Feature Manager is showing (text or screenshot).",
            },
            {
                name: "Browser",
                value: "e.g. Chrome, Firefox, Edge, Safari, TornPDA (name + version if you know it).",
            },
            { name: "Device + OS", value: "e.g. PC with Windows 11, Android or iOS." },
        )
        .setFooter({
            text: "Bugs without this info usually can't be reproduced or fixed. Thanks!",
        });
}

export class BugReportCommand extends Command {
    public constructor(context: Command.LoaderContext, options: Command.Options) {
        super(context, {
            ...options,
            name: "bug-report",
            description: "Shows what information a bug report should contain",
            runIn: CommandOptionsRunTypeEnum.GuildAny,
        });
    }

    public override registerApplicationCommands(registry: Command.Registry) {
        registry.registerChatInputCommand((builder) =>
            builder
                .setName(this.name)
                .setDescription(this.description)
                .setDefaultMemberPermissions(null),
        );
    }

    public async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
        const bugChannelId = getBugChannel(db, interaction.guildId!);

        await interaction.reply({ embeds: [buildBugReportEmbed(bugChannelId)] });
    }
}
