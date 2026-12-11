// Zero-setup store: one JSON file on disk. Good for trying the app locally.
// It is not safe for production (serverless hosts wipe the disk), so set
// MONGODB_URI before you launch.

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Generation, LedgerEntry, Stats, Store, User } from "./types";

interface Data {
  users: User[];
  generations: Generation[];
  ledger: LedgerEntry[];
  applied: string[];
}

const dir =
  process.env.DATA_DIR ||
  (process.env.VERCEL ? path.join(os.tmpdir(), "studio-data") : path.join(process.cwd(), ".data"));
const file = path.join(dir, "db.json");

function load(): Data {
  try {
    return { applied: [], ...JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch {
    return { users: [], generations: [], ledger: [], applied: [] };
  }
}

export function fileStore(): Store {
  const data = load();
  const save = () => {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, file);
  };
  const user = (id: string) => data.users.find((u) => u.id === id) ?? null;
  const copy = <T,>(x: T | null): T | null => (x ? structuredClone(x) : null);

  return {
    kind: "file",
    async countUsers() {
      return data.users.length;
    },
    async createUser(u) {
      if (data.users.some((x) => x.email === u.email)) return null;
      data.users.push(structuredClone(u));
      save();
      return u;
    },
    async userByEmail(email) {
      return copy(data.users.find((u) => u.email === email) ?? null);
    },
    async userById(id) {
      return copy(user(id));
    },
    async listUsers(limit) {
      return structuredClone([...data.users].reverse().slice(0, limit));
    },
    async setRole(id, role) {
      const u = user(id);
      if (u) {
        u.role = role;
        save();
      }
    },
    async patchUser(id, patch) {
      const u = user(id);
      if (u) {
        Object.assign(u, patch);
        save();
      }
    },
    async changeEmail(id, email) {
      const u = user(id);
      if (!u || data.users.some((x) => x.email === email && x.id !== id)) return false;
      u.email = email;
      u.emailVerified = true;
      save();
      return true;
    },
    async nextTake(userId) {
      const u = user(userId);
      if (!u) return 1;
      u.takes = (u.takes ?? 0) + 1;
      save();
      return u.takes;
    },
    async addCredits(userId, delta, entry) {
      const u = user(userId);
      if (!u) return null;
      if (entry.uniqueRef) {
        const key = `${entry.reason}:${entry.uniqueRef}`;
        if (data.applied.includes(key)) return null;
        data.applied.push(key);
      }
      if (delta < 0 && u.credits < -delta) return null;
      u.credits += delta;
      data.ledger.push({
        id: randomUUID(),
        userId,
        delta,
        reason: entry.reason,
        ref: entry.ref ?? entry.uniqueRef,
        note: entry.note,
        createdAt: new Date().toISOString(),
      });
      save();
      return copy(u);
    },
    async ledger(userId, limit) {
      return structuredClone(
        data.ledger.filter((l) => l.userId === userId).reverse().slice(0, limit),
      );
    },
    async createGeneration(g) {
      data.generations.push(structuredClone(g));
      save();
    },
    async generation(id) {
      return copy(data.generations.find((g) => g.id === id) ?? null);
    },
    async patchGeneration(id, patch) {
      const g = data.generations.find((x) => x.id === id);
      if (!g) return null;
      Object.assign(g, patch);
      save();
      return copy(g);
    },
    async claimRefund(id) {
      const g = data.generations.find((x) => x.id === id);
      if (!g || g.refunded) return false;
      g.refunded = true;
      save();
      return true;
    },
    async listGenerations(userId, limit, before, kind) {
      return structuredClone(
        data.generations
          .filter(
            (g) =>
              g.userId === userId &&
              (!before || g.createdAt < before) &&
              (!kind || (g.kind === kind && g.status === "done")),
          )
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
          .slice(0, limit),
      );
    },
    async deleteGeneration(id, userId) {
      const i = data.generations.findIndex((g) => g.id === id && g.userId === userId);
      if (i < 0) return false;
      data.generations.splice(i, 1);
      save();
      return true;
    },
    async generationCounts() {
      const counts: Record<string, number> = {};
      for (const g of data.generations) counts[g.userId] = (counts[g.userId] ?? 0) + 1;
      return counts;
    },
    async stats(): Promise<Stats> {
      const sum = (reason: string) =>
        data.ledger.filter((l) => l.reason === reason).reduce((a, l) => a + l.delta, 0);
      return {
        users: data.users.length,
        generations: data.generations.length,
        done: data.generations.filter((g) => g.status === "done").length,
        failed: data.generations.filter((g) => g.status === "failed").length,
        creditsSold: sum("purchase"),
        creditsSpent: -(sum("generation") + sum("refund")),
        creditsGranted: sum("admin_grant") + sum("signup_bonus"),
        ownerListCost: data.generations
          .filter((g) => g.cost === 0 && g.status === "done")
          .reduce((a, g) => a + g.listCost, 0),
      };
    },
  };
}
