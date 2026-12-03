import { Command } from "@sapphire/framework";
import { ChannelType, PermissionFlagsBits } from "discord.js";
import { db } from "../database/client";
import { setBugChannel } from "../database/settings";

const COMMAND_NAME = "assistant-config";
const COMMAND_DESCRIPTION = "Manage this server's TT Assistant settings";

const BUG_CHANNEL_GROUP = "bug-channel";
const BUG_CHANNEL_GROUP_DESCRIPTION = "Where members should post bug reports";

const SET_SUBCOMMAND = "set";
const SET_SUBCOMMAND_DESCRIPTION = "Point /bug-report at a channel";

const CHANNEL_OPTION = "channel";
const CHANNEL_OPTION_DESCRIPTION = "The channel members should post bug reports in";

export class AssistantConfigCommand extends Command {
    public constructor(context: Command.LoaderContext, options: Command.Options) {
        super(context, {
            ...options,
            name: COMMAND_NAME,
            description: COMMAND_DESCRIPTION,
            preconditions: ["GuildOnly"],
        });
    }

    public override registerApplicationCommands(registry: Command.Registry) {
        registry.registerChatInputCommand((builder) =>
            builder
                .setName(COMMAND_NAME)
                .setDescription(COMMAND_DESCRIPTION)
                .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
                .addSubcommandGroup((group) =>
                    group
                        .setName(BUG_CHANNEL_GROUP)
                        .setDescription(BUG_CHANNEL_GROUP_DESCRIPTION)
                        .addSubcommand((subcommand) =>
                            subcommand
                                .setName(SET_SUBCOMMAND)
                                .setDescription(SET_SUBCOMMAND_DESCRIPTION)
                                .addChannelOption((option) =>
                                    option
                                        .setName(CHANNEL_OPTION)
                                        .setDescription(CHANNEL_OPTION_DESCRIPTION)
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
            ephemeral: true,
        });
    }
}
