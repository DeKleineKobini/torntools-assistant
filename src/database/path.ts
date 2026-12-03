import "dotenv/config";

/** Overridable so the file can live outside the repo, e.g. in a container volume. */
export const DATABASE_PATH = process.env.DATABASE_PATH ?? "data/assistant.sqlite";
