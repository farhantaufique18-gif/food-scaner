// Picks the real database: Postgres when DATABASE_URL is set, otherwise a private Vercel Blob store.
import postgres from "postgres";
import { BlobRepository } from "./blob";
import { PostgresRepository } from "./postgres";
import { ConfigError, type Repository } from "./types";

let repo: Repository | null = null;

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

export function getRepo(): Repository {
  if (repo) return repo;
  const url = databaseUrl();
  if (url) {
    const sql = postgres(url, { max: 3, ssl: url.includes("localhost") ? false : "require", prepare: false });
    repo = new PostgresRepository(
      (text, params = []) => sql.unsafe(text, params as never[]) as unknown as Promise<Record<string, unknown>[]>,
      (script) => sql.unsafe(script),
    );
  } else if (process.env.BLOB_READ_WRITE_TOKEN) {
    repo = new BlobRepository();
  } else {
    throw new ConfigError(
      "No database is connected. Set DATABASE_URL (Postgres/Neon) or connect a private Vercel Blob store (BLOB_READ_WRITE_TOKEN).",
    );
  }
  return repo;
}

/** For tests only. */
export function setRepoForTests(r: Repository) {
  repo = r;
}

export { ConfigError };
