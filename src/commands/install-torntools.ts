import { Command, CommandOptionsRunTypeEnum } from "@sapphire/framework";
import { EmbedBuilder } from "discord.js";

function buildInstallEmbed(): EmbedBuilder {
    return new EmbedBuilder()
        .setColor("#00a500")
        .setTitle(":arrow_down: Install TornTools")
        .setDescription(
            "Pick the store for your browser. Each listing covers the browsers listed under it.",
        )
        .addFields(
            {
                name: "Chrome Web Store",
                value: [
                    "[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/torntools/hjpaapdjcgbmeikfnahipphknonhlhib)",
                    "**Browsers:** Chrome, Edge, Brave, Opera, Vivaldi, and other Chromium browsers.",
                ].join("\n"),
            },
            {
                name: "Microsoft Edge Add-ons",
                value: [
                    "[Install from Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/torntools/jpjcipoihjdechmeakebibhfhnmgflhj)",
                    "**Browsers:** Edge.",
                ].join("\n"),
            },
            {
                name: "Firefox Add-ons",
                value: [
                    "[Install from Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/torn-tools/)",
                    "**Browsers:** Firefox and Firefox for Android.",
                ].join("\n"),
            },
            {
                name: "iOS",
                value: [
                    "[Install from the App Store](https://apps.apple.com/us/app/torn-tools/id6499275748)",
                    "**Browsers:** Safari.",
                ].join("\n"),
            },
            {
                name: "Userscripts (Greasy Fork)",
                value: [
                    "[Browse the TornTools userscript set](https://greasyfork.org/en/scripts?set=595164)",
                    "**Browsers:** TornPDA or any browser with a userscript manager, such as Tampermonkey or Violentmonkey.",
                ].join("\n"),
            },
        );
}

export class InstallTorntoolsCommand extends Command {
    public constructor(context: Command.LoaderContext, options: Command.Options) {
        super(context, {
            ...options,
            name: "install-torntools",
            description: "Shows where to install TornTools for each browser",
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
        await interaction.reply({ embeds: [buildInstallEmbed()] });
    }
}
