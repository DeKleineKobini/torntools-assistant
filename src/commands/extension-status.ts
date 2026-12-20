import { Command, CommandOptionsRunTypeEnum } from "@sapphire/framework";
import { MessageFlags, PermissionFlagsBits } from "discord.js";
import { db } from "../database/client";
import {
    ensureVersion,
    getTrackedMessage,
    getVersionRows,
    listTrackedVersions,
    setStoreStatus,
} from "../database/extension-status";
import {
    checkAwaitingRows,
    deleteTrackedMessage,
    refreshTrackedMessage,
    sendTrackedMessage,
    trackedMessageExists,
} from "../features/extension-status/service";
import {
    STATUS_LABELS,
    STORES,
    STORE_LABELS,
    type ManualStatus,
    type Store,
} from "../features/extension-status/stores";

const VERSION_OPTION = "version";
const STORE_OPTION = "store";
const STATUS_OPTION = "status";
const INFO_OPTION = "info";

const MANUAL_STATUS_CHOICES: { name: string; value: ManualStatus }[] = [
    { name: STATUS_LABELS.awaiting, value: "awaiting" },
    { name: STATUS_LABELS.cancelled, value: "cancelled" },
    { name: STATUS_LABELS.on_hold, value: "on_hold" },
];

export class ExtensionStatusCommand extends Command {
    public constructor(context: Command.LoaderContext, options: Command.Options) {
        super(context, {
            ...options,
            name: "extension-status",
            description: "Track TornTools extension upload status per store",
            runIn: CommandOptionsRunTypeEnum.GuildAny,
        });
    }

    public override registerApplicationCommands(registry: Command.Registry) {
        registry.registerChatInputCommand((builder) =>
            builder
                .setName(this.name)
                .setDescription(this.description)
                .addSubcommand((subcommand) =>
                    subcommand
                        .setName("view")
                        .setDescription("Post and keep a status message updated for a version")
                        .addStringOption((option) =>
                            option
                                .setName(VERSION_OPTION)
                                .setDescription("Extension version, e.g. 9.5.0")
                                .setRequired(true),
                        ),
                )
                .addSubcommand((subcommand) =>
                    subcommand
                        .setName("set")
                        .setDescription("Manually set a store's status for a version")
                        .addStringOption((option) =>
                            option
                                .setName(VERSION_OPTION)
                                .setDescription("Extension version, e.g. 9.5.0")
                                .setRequired(true),
                        )
                        .addStringOption((option) =>
                            option
                                .setName(STORE_OPTION)
                                .setDescription("The store to update")
                                .setRequired(true)
                                .addChoices(
                                    ...STORES.map((store) => ({
                                        name: STORE_LABELS[store],
                                        value: store,
                                    })),
                                ),
                        )
                        .addStringOption((option) =>
                            option
                                .setName(STATUS_OPTION)
                                .setDescription("The status to set")
                                .setRequired(true)
                                .addChoices(...MANUAL_STATUS_CHOICES),
                        )
                        .addStringOption((option) =>
                            option
                                .setName(INFO_OPTION)
                                .setDescription("Optional note shown with cancelled/on hold")
                                .setMaxLength(1000)
                                .setRequired(false),
                        ),
                )
                .addSubcommand((subcommand) =>
                    subcommand
                        .setName("delete")
                        .setDescription("Delete a tracked status view for a version")
                        .addStringOption((option) =>
                            option
                                .setName(VERSION_OPTION)
                                .setDescription("Extension version, e.g. 9.5.0")
                                .setAutocomplete(true)
                                .setRequired(true),
                        ),
                ),
        );
    }

    public override async autocompleteRun(
        interaction: Parameters<NonNullable<Command["autocompleteRun"]>>[0],
    ) {
        const focused = interaction.options.getFocused(true);
        if (
            interaction.options.getSubcommand(false) === "delete" &&
            focused.name === VERSION_OPTION
        ) {
            const query = String(focused.value).toLowerCase();
            const choices = listTrackedVersions(db)
                .filter((version) => version.toLowerCase().includes(query))
                .slice(0, 25)
                .map((version) => ({ name: version, value: version }));
            await interaction.respond(choices);
            return;
        }

        await interaction.respond([]);
    }

    public async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
        const subcommand = interaction.options.getSubcommand(true);
        if (subcommand === "view") {
            await this.handleView(interaction);
            return;
        }
        if (subcommand === "delete") {
            await this.handleDelete(interaction);
            return;
        }

        await this.handleSet(interaction);
    }

    private async handleView(interaction: Command.ChatInputCommandInteraction) {
        const version = interaction.options.getString(VERSION_OPTION, true).trim();

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const tracked = getTrackedMessage(db, version);
        if (tracked && (await trackedMessageExists(interaction.client, tracked))) {
            await interaction.editReply({
                content: `Status for v${version} is already tracked in <#${tracked.channelId}>.`,
            });
            return;
        }

        ensureVersion(db, version);
        const awaiting = getVersionRows(db, version).filter((row) => row.status === "awaiting");
        await checkAwaitingRows(awaiting);

        const posted = await sendTrackedMessage(version, interaction.channel);
        if (!posted) {
            await interaction.editReply({
                content: "I can't post messages in this channel.",
            });
            return;
        }

        await interaction.editReply({ content: `Status for v${version} posted here.` });
    }

    private async handleDelete(interaction: Command.ChatInputCommandInteraction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
            await interaction.reply({
                content: "You need Manage Server to delete upload statuses.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const version = interaction.options.getString(VERSION_OPTION, true).trim();
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const deleted = await deleteTrackedMessage(interaction.client, version);
        await interaction.editReply({
            content: deleted
                ? `Deleted status view for v${version}.`
                : `No tracked status view for v${version}.`,
        });
    }

    private async handleSet(interaction: Command.ChatInputCommandInteraction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
            await interaction.reply({
                content: "You need Manage Server to update upload statuses.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const version = interaction.options.getString(VERSION_OPTION, true).trim();
        const store = interaction.options.getString(STORE_OPTION, true) as Store;
        const status = interaction.options.getString(STATUS_OPTION, true) as ManualStatus;
        const info = interaction.options.getString(INFO_OPTION)?.trim() || null;

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        ensureVersion(db, version);
        setStoreStatus(
            db,
            version,
            store,
            status,
            status === "awaiting" ? null : info,
            interaction.user.id,
            Date.now(),
        );

        if (getTrackedMessage(db, version)) {
            await refreshTrackedMessage(interaction.client, version);
        } else {
            await sendTrackedMessage(version, interaction.channel);
        }

        await interaction.editReply({
            content: `${STORE_LABELS[store]} for v${version} set to ${STATUS_LABELS[status]}.`,
        });
    }
}
