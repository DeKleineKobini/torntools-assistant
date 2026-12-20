# TT Assistant

Discord bot for the Torn Tools community. Its `/bug-report` command posts a checklist of the
information a bug report must contain, so members know what to include before filing one, and its
`/data-dump` command explains how to create a full data dump when a developer asks for one.
`/assistant-config` lets a server point `/bug-report` at its own bug report channel.

## Add the bot to your server

[**Invite link**](https://discord.com/oauth2/authorize?client_id=1559938950225993872&permissions=19456&scope=bot+applications.commands)

Scopes requested: `bot` + `applications.commands` (the second scope registers the slash commands).

## Permissions

The invite requests only the permissions the bot actually uses:

| Permission    | Bit       | Value   | Why the bot needs it               |
| ------------- | --------- | ------- | ---------------------------------- |
| View Channels | `1 << 10` | `1024`  | See the channels it posts in.      |
| Send Messages | `1 << 11` | `2048`  | Post the checklist.                |
| Embed Links   | `1 << 14` | `16384` | The checklist is sent as an embed. |
| **Total**     |           | `19456` |                                    |

The bot deliberately does **not** request `Manage Server`, `Manage Roles`, `Administrator`, or any
other elevated permission. It needs no privileged gateway intents.

## Self-hosting

1. Create a new application in the [Discord Developer Portal](https://discord.com/developers/applications)
   and name it **TT Assistant**.
2. On the **Bot** tab, click **Reset Token** and copy the token.
3. Invite the bot with the invite link above, substituting the application id from the
   **General Information** tab.
4. Install and run:

    ```bash
    bun install
    cp .env.example .env   # paste the token into DISCORD_TOKEN
    bun run dev
    ```

`/bug-report` is registered globally on startup; the first registration can take a while to show
up in Discord. Environment variables: `DISCORD_TOKEN`, and optionally `DATABASE_PATH` (defaults to
`data/assistant.sqlite`).

The bot keeps settings in SQLite, so apply the migrations once before the first start (and after
every update that ships a new migration):

```bash
bun run db:migrate
```

The bot refuses to start when the database has no tables, so a forgotten migration fails loudly
instead of silently behaving as if nothing were configured.

## Commands

| Command              | Purpose                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `/bug-report`        | Post the bug report checklist, pointing at the server's configured bug channel.                        |
| `/data-dump`         | Post the full data dump guide, with an optional `full` flag for `fullDataDump(false)`.                 |
| `/install-torntools` | Post the store links for every platform, with the browsers each listing covers.                        |
| `/assistant-config`  | Server settings. `bug-channel set channel:#x` sets where `/bug-report` points. Requires Manage Server. |
| `/extension-status`  | Tracks extension upload status per store. Requires Manage Server.                                      |

`/assistant-config` is gated on the **user's** Manage Server permission; the bot itself still needs
nothing beyond the permissions listed above.

## Development

```bash
bun run check         # oxlint + oxfmt --check
bun run check:write   # auto-fix lint issues and formatting
bun run test          # bun test
bun run db:generate   # new migration from src/database/schema.ts after a schema change
bun run db:migrate    # apply migrations to the configured database
```

The database layer is Drizzle ORM over `bun:sqlite` (`src/database/`). Switching to another database
means changing the driver in `src/database/client.ts` and the dialect in `drizzle.config.ts`; the
schema in `src/database/schema.ts` and the settings helpers stay as they are.
