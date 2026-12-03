import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { db } from "./client";

// Run from the repository root: `bun run db:migrate`.
migrate(db, { migrationsFolder: "drizzle" });

console.log("Migrations applied.");
