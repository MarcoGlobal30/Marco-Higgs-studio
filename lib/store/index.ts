import { fileStore } from "./file";
import { mongoStore } from "./mongo";
import type { Store } from "./types";

export * from "./types";

const g = globalThis as unknown as { __studioFile?: Store };

/** MongoDB when MONGODB_URI is set, otherwise a local JSON file. */
export async function getStore(): Promise<Store> {
  if (process.env.MONGODB_URI) return mongoStore();
  g.__studioFile ??= fileStore();
  return g.__studioFile;
}
