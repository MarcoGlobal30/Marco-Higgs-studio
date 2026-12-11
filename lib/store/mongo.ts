// Production store: MongoDB (Atlas free tier is enough to start).

import { randomUUID } from "node:crypto";
import { MongoClient, type Collection, type Db } from "mongodb";
import type { Generation, LedgerEntry, Stats, Store, User } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = { _id: string; [key: string]: any };

const toDoc = <T extends { id: string }>(x: T): Doc => {
  const { id, ...rest } = x;
  return { _id: id, ...rest };
};
const fromDoc = <T,>(d: Doc | null): T | null => {
  if (!d) return null;
  const { _id, ...rest } = d;
  return { id: _id, ...rest } as T;
};
const duplicate = (e: unknown) => (e as { code?: number }).code === 11000;

const g = globalThis as unknown as { __studioDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const client = new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 10 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "studio");
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("generations").createIndex({ userId: 1, createdAt: -1 }),
    db.collection("ledger").createIndex({ userId: 1, createdAt: -1 }),
  ]);
  return db;
}

export async function mongoStore(): Promise<Store> {
  g.__studioDb ??= connect().catch((e) => {
    g.__studioDb = undefined;
    throw e;
  });
  const db = await g.__studioDb;
  const users: Collection<Doc> = db.collection("users");
  const gens: Collection<Doc> = db.collection("generations");
  const ledger: Collection<Doc> = db.collection("ledger");

  const sumLedger = async (reason: string) => {
    const [row] = await ledger
      .aggregate<{ total: number }>([
        { $match: { reason } },
        { $group: { _id: null, total: { $sum: "$delta" } } },
      ])
      .toArray();
    return row?.total ?? 0;
  };

  return {
    kind: "mongo",
    async countUsers() {
      return users.estimatedDocumentCount();
    },
    async createUser(u) {
      try {
        await users.insertOne(toDoc(u));
        return u;
      } catch (e) {
        if (duplicate(e)) return null;
        throw e;
      }
    },
    async userByEmail(email) {
      return fromDoc<User>(await users.findOne({ email }));
    },
    async userById(id) {
      return fromDoc<User>(await users.findOne({ _id: id }));
    },
    async listUsers(limit) {
      const docs = await users.find().sort({ createdAt: -1 }).limit(limit).toArray();
      return docs.map((d) => fromDoc<User>(d)!);
    },
    async setRole(id, role) {
      await users.updateOne({ _id: id }, { $set: { role } });
    },
    async patchUser(id, patch) {
      await users.updateOne({ _id: id }, { $set: patch });
    },
    async changeEmail(id, email) {
      try {
        const res = await users.updateOne({ _id: id }, { $set: { email, emailVerified: true } });
        return res.matchedCount === 1;
      } catch (e) {
        if (duplicate(e)) return false;
        throw e;
      }
    },
    async nextTake(userId) {
      const doc = await users.findOneAndUpdate(
        { _id: userId },
        { $inc: { takes: 1 } },
        { returnDocument: "after" },
      );
      return (doc?.takes as number) ?? 1;
    },
    async addCredits(userId, delta, entry) {
      const row = {
        userId,
        delta,
        reason: entry.reason,
        ref: entry.ref ?? entry.uniqueRef,
        note: entry.note,
        createdAt: new Date().toISOString(),
      };
      if (entry.uniqueRef) {
        // Ledger row first: its fixed _id makes a repeated webhook a no-op.
        try {
          await ledger.insertOne({ _id: `${entry.reason}:${entry.uniqueRef}`, ...row });
        } catch (e) {
          if (duplicate(e)) return null;
          throw e;
        }
        return fromDoc<User>(
          await users.findOneAndUpdate(
            { _id: userId },
            { $inc: { credits: delta } },
            { returnDocument: "after" },
          ),
        );
      }
      const filter = delta < 0 ? { _id: userId, credits: { $gte: -delta } } : { _id: userId };
      const doc = await users.findOneAndUpdate(
        filter,
        { $inc: { credits: delta } },
        { returnDocument: "after" },
      );
      if (!doc) return null;
      await ledger.insertOne({ _id: randomUUID(), ...row });
      return fromDoc<User>(doc);
    },
    async ledger(userId, limit) {
      const docs = await ledger.find({ userId }).sort({ createdAt: -1 }).limit(limit).toArray();
      return docs.map((d) => fromDoc<LedgerEntry>(d)!);
    },
    async createGeneration(gen) {
      await gens.insertOne(toDoc(gen));
    },
    async generation(id) {
      return fromDoc<Generation>(await gens.findOne({ _id: id }));
    },
    async patchGeneration(id, patch) {
      const { id: _drop, ...set } = patch;
      void _drop;
      return fromDoc<Generation>(
        await gens.findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: "after" }),
      );
    },
    async claimRefund(id) {
      const res = await gens.updateOne(
        { _id: id, refunded: { $ne: true } },
        { $set: { refunded: true } },
      );
      return res.modifiedCount === 1;
    },
    async listGenerations(userId, limit, before, kind) {
      const filter: Record<string, unknown> = { userId };
      if (before) filter.createdAt = { $lt: before };
      if (kind) Object.assign(filter, { kind, status: "done" });
      const docs = await gens.find(filter).sort({ createdAt: -1 }).limit(limit).toArray();
      return docs.map((d) => fromDoc<Generation>(d)!);
    },
    async deleteGeneration(id, userId) {
      const res = await gens.deleteOne({ _id: id, userId });
      return res.deletedCount === 1;
    },
    async generationCounts() {
      const rows = await gens
        .aggregate<{ _id: string; n: number }>([{ $group: { _id: "$userId", n: { $sum: 1 } } }])
        .toArray();
      return Object.fromEntries(rows.map((r) => [r._id, r.n]));
    },
    async stats(): Promise<Stats> {
      const [nUsers, nGens, done, failed, sold, spent, refunded, granted, bonus, owner] =
        await Promise.all([
          users.estimatedDocumentCount(),
          gens.estimatedDocumentCount(),
          gens.countDocuments({ status: "done" }),
          gens.countDocuments({ status: "failed" }),
          sumLedger("purchase"),
          sumLedger("generation"),
          sumLedger("refund"),
          sumLedger("admin_grant"),
          sumLedger("signup_bonus"),
          gens
            .aggregate<{ total: number }>([
              { $match: { cost: 0, status: "done" } },
              { $group: { _id: null, total: { $sum: "$listCost" } } },
            ])
            .toArray(),
        ]);
      return {
        users: nUsers,
        generations: nGens,
        done,
        failed,
        creditsSold: sold,
        creditsSpent: -(spent + refunded),
        creditsGranted: granted + bonus,
        ownerListCost: owner[0]?.total ?? 0,
      };
    },
  };
}
