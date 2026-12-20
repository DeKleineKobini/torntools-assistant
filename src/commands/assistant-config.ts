import { Command, CommandOptionsRunTypeEnum } from "@sapphire/framework";
import { ChannelType, MessageFlags, PermissionFlagsBits } from "discord.js";
import { db } from "../database/client";
import { setBugChannel } from "../database/settings";

const CHANNEL_OPTION = "channel";

export class AssistantConfigCommand extends Command {
    public constructor(context: Command.LoaderContext, options: Command.Options) {
        super(context, {
            ...options,
            name: "assistant-config",
            description: "Manage this server's TT Assistant settings",
            runIn: CommandOptionsRunTypeEnum.GuildAny,
        });
    }

    public override registerApplicationCommands(registry: Command.Registry) {
        registry.registerChatInputCommand((builder) =>
            builder
                .setName(this.name)
                .setDescription(this.description)
                .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
                .addSubcommandGroup((group) =>
                    group
                        .setName("bug-channel")
                        .setDescription("Where members should post bug reports")
                        .addSubcommand((subcommand) =>
                            subcommand
                                .setName("set")
                                .setDescription("Point /bug-report at a channel")
                                .addChannelOption((option) =>
                                    option
                                        .setName(CHANNEL_OPTION)
                                        .setDescription(
                                            "The channel members should post bug reports in",
                                        )
                                        .addChannelTypes(
                                            ChannelType.GuildText,
                                            ChannelType.GuildAnnouncement,
                                            ChannelType.GuildForum,
                                        )
                                        .setRequired(true),
                                ),
                        ),
                ),
        );
    }

    public async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
        const channel = interaction.options.getChannel(CHANNEL_OPTION, true);

        setBugChannel(db, interaction.guildId!, channel.id);

        await interaction.reply({
            content: `Bug reports now point to <#${channel.id}>.`,
            flags: MessageFlags.Ephemeral,
        });
    }
}
