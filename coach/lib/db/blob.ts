// Private Vercel Blob repository: one JSON document per record, stored under the
// user's own folder (u/<userId>/...). Used when no Postgres DATABASE_URL is set.
import { del, get, list, put } from "@vercel/blob";
import type { FoodEntry, Profile, WeightLog } from "../types";
import type { Repository, UserRecord } from "./types";

const OPTS = { access: "private" as const, contentType: "application/json", addRandomSuffix: false, allowOverwrite: true };

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function readJson<T>(pathname: string): Promise<T | null> {
  const res = await get(pathname, { access: "private", useCache: false });
  if (!res || !res.stream) return null;
  return JSON.parse(await new Response(res.stream).text()) as T;
}
const writeJson = (pathname: string, data: unknown) => put(pathname, JSON.stringify(data), OPTS);

const safeId = (id: string) => {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid id");
  return id;
};
const userDir = (userId: string) => `u/${safeId(userId)}`;

async function listAll(prefix: string) {
  const out: { pathname: string }[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

function datesBetween(from: string, to: string) {
  const out: string[] = [];
  const d = new Date(from + "T00:00:00Z");
  const end = new Date(to + "T00:00:00Z");
  while (d <= end && out.length < 400) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

export class BlobRepository implements Repository {
  readonly kind = "blob" as const;

  async createUser(email: string, passwordHash: string) {
    const key = `users/by-email/${await sha256(email)}.json`;
    if (await readJson(key)) throw new Error("EMAIL_TAKEN");
    const user: UserRecord = { id: crypto.randomUUID(), email, password_hash: passwordHash, created_at: new Date().toISOString() };
    await writeJson(key, user);
    await writeJson(`${userDir(user.id)}/user.json`, { id: user.id, email, created_at: user.created_at, email_key: key });
    return user;
  }
  async findUserByEmail(email: string) {
    return readJson<UserRecord>(`users/by-email/${await sha256(email)}.json`);
  }
  async findUserById(id: string) {
    const meta = await readJson<{ email_key: string }>(`${userDir(id)}/user.json`);
    return meta ? readJson<UserRecord>(meta.email_key) : null;
  }

  getProfile(userId: string) {
    return readJson<Profile>(`${userDir(userId)}/profile.json`);
  }
  async saveProfile(userId: string, profile: Profile) {
    const p = { ...profile, user_id: userId, updated_at: new Date().toISOString() };
    await writeJson(`${userDir(userId)}/profile.json`, p);
    return p;
  }

  async listEntries(userId: string, from: string, to: string) {
    const days = datesBetween(from, to);
    const lists = await Promise.all(days.map((d) => listAll(`${userDir(userId)}/entries/${d}/`)));
    const entries = await Promise.all(lists.flat().map((b) => readJson<FoodEntry>(b.pathname)));
    return entries.filter((e): e is FoodEntry => !!e && e.user_id === userId).sort((a, b) => (a.date + a.created_at).localeCompare(b.date + b.created_at));
  }
  private async findEntryPath(userId: string, id: string) {
    const index = await readJson<{ date: string }>(`${userDir(userId)}/entry-index/${safeId(id)}.json`);
    return index ? `${userDir(userId)}/entries/${index.date}/${id}.json` : null;
  }
  async getEntry(userId: string, id: string) {
    const path = await this.findEntryPath(userId, id);
    return path ? readJson<FoodEntry>(path) : null;
  }
  async saveEntry(userId: string, entry: FoodEntry) {
    const e = { ...entry, user_id: userId };
    const oldPath = await this.findEntryPath(userId, e.id);
    const newPath = `${userDir(userId)}/entries/${e.date}/${safeId(e.id)}.json`;
    await writeJson(newPath, e);
    await writeJson(`${userDir(userId)}/entry-index/${e.id}.json`, { date: e.date });
    if (oldPath && oldPath !== newPath) await del(oldPath);
    return e;
  }
  async deleteEntry(userId: string, id: string) {
    const path = await this.findEntryPath(userId, id);
    if (!path) return false;
    await del([path, `${userDir(userId)}/entry-index/${safeId(id)}.json`]);
    return true;
  }

  async listWeights(userId: string, from: string, to: string) {
    const blobs = await listAll(`${userDir(userId)}/weights/`);
    const wanted = blobs.filter((b) => {
      const d = b.pathname.split("/").pop()!.replace(".json", "");
      return d >= from && d <= to;
    });
    const logs = await Promise.all(wanted.map((b) => readJson<WeightLog>(b.pathname)));
    return logs.filter((l): l is WeightLog => !!l).sort((a, b) => a.date.localeCompare(b.date));
  }
  async saveWeight(userId: string, log: WeightLog) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(log.date)) throw new Error("Invalid date");
    const l = { ...log, user_id: userId };
    await writeJson(`${userDir(userId)}/weights/${log.date}.json`, l);
    return l;
  }
}
