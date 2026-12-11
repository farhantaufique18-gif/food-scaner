// Postgres repository (Neon or any Postgres). Every query is scoped by user_id.
import type { FoodEntry, Profile, WeightLog } from "../types";
import { NUTRIENT_KEYS } from "../types";
import { SCHEMA_SQL } from "./schema.sql";
import type { Repository, UserRecord } from "./types";

export type QueryFn = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));
const day = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const json = <T>(v: unknown, fallback: T): T => (typeof v === "string" ? JSON.parse(v) : (v as T) ?? fallback);

export class PostgresRepository implements Repository {
  readonly kind = "postgres" as const;
  private ready: Promise<void> | null = null;
  constructor(private q: QueryFn, private exec: (sql: string) => Promise<unknown>) {}

  private init() {
    this.ready ??= this.exec(SCHEMA_SQL).then(() => undefined).catch((e) => {
      this.ready = null;
      throw e;
    });
    return this.ready;
  }
  private async query(text: string, params: unknown[] = []) {
    await this.init();
    return this.q(text, params);
  }

  private toUser(r: Record<string, unknown>): UserRecord {
    return { id: String(r.id), email: String(r.email), password_hash: String(r.password_hash), created_at: iso(r.created_at) };
  }

  async createUser(email: string, passwordHash: string) {
    const rows = await this.query(
      "INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3) RETURNING *",
      [crypto.randomUUID(), email, passwordHash],
    );
    return this.toUser(rows[0]);
  }
  async findUserByEmail(email: string) {
    const rows = await this.query("SELECT * FROM users WHERE email = $1", [email]);
    return rows[0] ? this.toUser(rows[0]) : null;
  }
  async findUserById(id: string) {
    const rows = await this.query("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0] ? this.toUser(rows[0]) : null;
  }

  async getProfile(userId: string): Promise<Profile | null> {
    const rows = await this.query("SELECT * FROM user_profiles WHERE user_id = $1", [userId]);
    const r = rows[0];
    if (!r) return null;
    return {
      user_id: String(r.user_id), name: String(r.name ?? ""), weight: Number(r.weight), height: Number(r.height),
      age: Number(r.age), sex: r.sex as Profile["sex"], activity_level: r.activity_level as Profile["activity_level"],
      goal: r.goal as Profile["goal"], dietary_preferences: r.dietary_preferences as Profile["dietary_preferences"],
      allergies: json(r.allergies, []), conditions: json(r.conditions, []), manual_targets: Boolean(r.manual_targets),
      calorie_target: Number(r.calorie_target), protein_target: Number(r.protein_target), carb_target: Number(r.carb_target),
      fat_target: Number(r.fat_target), fiber_target: Number(r.fiber_target), updated_at: iso(r.updated_at),
    };
  }
  async saveProfile(userId: string, p: Profile) {
    await this.query(
      `INSERT INTO user_profiles (user_id, name, weight, height, age, sex, activity_level, goal, dietary_preferences,
        allergies, conditions, manual_targets, calorie_target, protein_target, carb_target, fat_target, fiber_target, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16,$17, now())
       ON CONFLICT (user_id) DO UPDATE SET name=$2, weight=$3, height=$4, age=$5, sex=$6, activity_level=$7, goal=$8,
        dietary_preferences=$9, allergies=$10::jsonb, conditions=$11::jsonb, manual_targets=$12, calorie_target=$13,
        protein_target=$14, carb_target=$15, fat_target=$16, fiber_target=$17, updated_at=now()`,
      [userId, p.name, p.weight, p.height, p.age, p.sex, p.activity_level, p.goal, p.dietary_preferences,
        JSON.stringify(p.allergies), JSON.stringify(p.conditions), p.manual_targets, p.calorie_target,
        p.protein_target, p.carb_target, p.fat_target, p.fiber_target],
    );
    return (await this.getProfile(userId))!;
  }

  private toEntry(r: Record<string, unknown>): FoodEntry {
    const e: Record<string, unknown> = {
      id: String(r.id), user_id: String(r.user_id), date: day(r.date), meal_type: r.meal_type, food_name: r.food_name,
      portion: r.portion, estimated_weight: Number(r.estimated_weight), confidence: Number(r.confidence), source: r.source,
      items: json(r.items, []), created_at: iso(r.created_at),
    };
    for (const k of NUTRIENT_KEYS) e[k] = Number(r[k] ?? 0);
    return e as unknown as FoodEntry;
  }
  async listEntries(userId: string, from: string, to: string) {
    const rows = await this.query(
      "SELECT * FROM food_entries WHERE user_id = $1 AND date BETWEEN $2 AND $3 ORDER BY date, created_at",
      [userId, from, to],
    );
    return rows.map((r) => this.toEntry(r));
  }
  async getEntry(userId: string, id: string) {
    const rows = await this.query("SELECT * FROM food_entries WHERE user_id = $1 AND id = $2", [userId, id]);
    return rows[0] ? this.toEntry(rows[0]) : null;
  }
  async saveEntry(userId: string, e: FoodEntry) {
    const cols = ["id", "user_id", "date", "meal_type", "food_name", "portion", "estimated_weight", ...NUTRIENT_KEYS, "confidence", "source", "items", "created_at"];
    const vals = [e.id, userId, e.date, e.meal_type, e.food_name, e.portion, e.estimated_weight, ...NUTRIENT_KEYS.map((k) => e[k]), e.confidence, e.source, JSON.stringify(e.items), e.created_at];
    const ph = cols.map((c, i) => (c === "items" ? `$${i + 1}::jsonb` : `$${i + 1}`));
    const updates = cols.filter((c) => !["id", "user_id", "created_at"].includes(c)).map((c) => `${c} = EXCLUDED.${c}`);
    // The WHERE clause stops an id belonging to another user from being overwritten.
    const rows = await this.query(
      `INSERT INTO food_entries (${cols.join(",")}) VALUES (${ph.join(",")})
       ON CONFLICT (id) DO UPDATE SET ${updates.join(", ")} WHERE food_entries.user_id = EXCLUDED.user_id RETURNING *`,
      vals,
    );
    if (!rows[0]) throw new Error("Entry not found");
    return this.toEntry(rows[0]);
  }
  async deleteEntry(userId: string, id: string) {
    const rows = await this.query("DELETE FROM food_entries WHERE user_id = $1 AND id = $2 RETURNING id", [userId, id]);
    return rows.length > 0;
  }

  async listWeights(userId: string, from: string, to: string) {
    const rows = await this.query("SELECT * FROM weight_logs WHERE user_id = $1 AND date BETWEEN $2 AND $3 ORDER BY date", [userId, from, to]);
    return rows.map((r) => ({ user_id: String(r.user_id), date: day(r.date), weight: Number(r.weight) }));
  }
  async saveWeight(userId: string, log: WeightLog) {
    await this.query(
      "INSERT INTO weight_logs (user_id, date, weight) VALUES ($1,$2,$3) ON CONFLICT (user_id, date) DO UPDATE SET weight = $3",
      [userId, log.date, log.weight],
    );
    return { ...log, user_id: userId };
  }
}
