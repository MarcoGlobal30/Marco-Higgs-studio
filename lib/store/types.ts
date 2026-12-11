import type { Kind, Params } from "../catalog";

export type Role = "user" | "owner";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  credits: number;
  role: Role;
  takes: number;
  createdAt: string;
  /** True once the address was confirmed from an emailed link. */
  emailVerified?: boolean;
  /** Sessions started before this moment stop working. */
  passwordChangedAt?: string;
}

export type UserPatch = Partial<Pick<User, "passwordHash" | "emailVerified" | "passwordChangedAt">>;

export type GenerationStatus = "queued" | "running" | "done" | "failed";

export interface Output {
  url: string;
  type: Kind;
  /** Placeholder art from demo mode, not a real model output. */
  demo?: boolean;
}

export interface Generation {
  id: string;
  userId: string;
  take: number;
  toolId: string;
  modelId: string;
  kind: Kind;
  params: Params;
  status: GenerationStatus;
  provider: "fal" | "demo";
  endpoint: string;
  requestId?: string;
  outputs: Output[];
  /** Credits charged (0 for owner accounts). */
  cost: number;
  /** Credits this would have cost a customer, kept for owner usage reports. */
  listCost: number;
  refunded?: boolean;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

export type LedgerReason = "signup_bonus" | "purchase" | "generation" | "refund" | "admin_grant";

export interface LedgerEntry {
  id: string;
  userId: string;
  delta: number;
  reason: LedgerReason;
  ref?: string;
  note?: string;
  createdAt: string;
}

export interface LedgerInput {
  reason: LedgerReason;
  ref?: string;
  note?: string;
  /** When set, the same reason+uniqueRef is only ever applied once (used for payments). */
  uniqueRef?: string;
}

export interface Stats {
  users: number;
  generations: number;
  done: number;
  failed: number;
  creditsSold: number;
  creditsSpent: number;
  creditsGranted: number;
  ownerListCost: number;
}

export interface Store {
  kind: "mongo" | "file";
  countUsers(): Promise<number>;
  /** Returns null when the email is already registered. */
  createUser(user: User): Promise<User | null>;
  userByEmail(email: string): Promise<User | null>;
  userById(id: string): Promise<User | null>;
  listUsers(limit: number): Promise<User[]>;
  setRole(id: string, role: Role): Promise<void>;
  patchUser(id: string, patch: UserPatch): Promise<void>;
  /** Moves an account to a new, confirmed address. False when another account already uses it. */
  changeEmail(id: string, email: string): Promise<boolean>;
  /** Increments the user's take counter and returns the new number. */
  nextTake(userId: string): Promise<number>;
  /**
   * Changes a balance and records why. Returns null when a spend exceeds the
   * balance, or when a uniqueRef has already been applied.
   */
  addCredits(userId: string, delta: number, entry: LedgerInput): Promise<User | null>;
  ledger(userId: string, limit: number): Promise<LedgerEntry[]>;
  createGeneration(g: Generation): Promise<void>;
  generation(id: string): Promise<Generation | null>;
  patchGeneration(id: string, patch: Partial<Generation>): Promise<Generation | null>;
  /** Marks a generation refunded; true only for the first caller. */
  claimRefund(id: string): Promise<boolean>;
  listGenerations(userId: string, limit: number, before?: string, kind?: Kind): Promise<Generation[]>;
  deleteGeneration(id: string, userId: string): Promise<boolean>;
  generationCounts(): Promise<Record<string, number>>;
  stats(): Promise<Stats>;
}
