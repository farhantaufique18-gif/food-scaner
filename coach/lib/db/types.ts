import type { FoodEntry, Profile, WeightLog } from "../types";

export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

/**
 * Storage contract. Every method that reads or writes personal data takes the
 * authenticated userId, so one user can never reach another user's rows.
 */
export interface Repository {
  readonly kind: "postgres" | "blob";
  createUser(email: string, passwordHash: string): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;

  getProfile(userId: string): Promise<Profile | null>;
  saveProfile(userId: string, profile: Profile): Promise<Profile>;

  listEntries(userId: string, fromDate: string, toDate: string): Promise<FoodEntry[]>;
  getEntry(userId: string, id: string): Promise<FoodEntry | null>;
  saveEntry(userId: string, entry: FoodEntry): Promise<FoodEntry>;
  deleteEntry(userId: string, id: string): Promise<boolean>;

  listWeights(userId: string, fromDate: string, toDate: string): Promise<WeightLog[]>;
  saveWeight(userId: string, log: WeightLog): Promise<WeightLog>;
}

export class ConfigError extends Error {}
