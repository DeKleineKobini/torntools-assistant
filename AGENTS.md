# AI Guidelines for TornTools Assistant

Discord bot for the TornTools community (Sapphire + discord.js, Drizzle over `bun:sqlite`).

## Rules

- **Colors are hex strings**: use lowercase `"#rrggbb"` (type `HexColorString` from `discord.js`). No numeric literals, named colors, `rgb()`, or `hsl()`.
- **Emojis use shortcodes**: standard emojis are written as Discord `:<key>:` shortcodes (e.g. `:white_check_mark:`), never as unicode characters. Custom emojis use `<:name:id>`.

## Development

```bash
bun run check         # oxlint + oxfmt --check + tsc --noEmit
bun run check:write   # auto-fix lint issues and formatting
bun run test          # bun test
bun run db:generate   # new migration from src/database/schema.ts
bun run db:migrate    # apply migrations
```

Formatting is oxfmt (4 spaces, double quotes, 160 columns, trailing commas); linting is oxlint.
