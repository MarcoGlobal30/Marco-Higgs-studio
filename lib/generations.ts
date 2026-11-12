import { backends } from "./catalog.server";
import { demoOutputs, provider } from "./providers";
import { getStore, type Generation } from "./store";

const STALE_MS = 30 * 60 * 1000;

/** Gives the credits back, once, when a generation fails. */
async function refund(gen: Generation) {
  if (gen.cost <= 0) return;
  const store = await getStore();
  if (await store.claimRefund(gen.id)) {
    await store.addCredits(gen.userId, gen.cost, { reason: "refund", ref: gen.id });
  }
}

export async function fail(gen: Generation, error: string): Promise<Generation> {
  const store = await getStore();
  const updated = await store.patchGeneration(gen.id, {
    status: "failed",
    error,
    completedAt: new Date().toISOString(),
  });
  await refund(gen);
  return { ...(updated ?? gen), refunded: gen.cost > 0 };
}

/** Asks the provider how a pending generation is doing and saves the answer. */
export async function refresh(gen: Generation): Promise<Generation> {
  if (gen.status === "done" || gen.status === "failed") return gen;
  const store = await getStore();

  if (Date.now() - new Date(gen.createdAt).getTime() > STALE_MS) {
    return fail(gen, "This took too long and was stopped.");
  }
  if (!gen.requestId) return gen;

  let job;
  try {
    job = await provider(gen.provider).check(gen);
  } catch {
    return gen; // provider hiccup: leave it pending and try again on the next poll
  }

  if (job.state === "failed") return fail(gen, job.error ?? "The model could not complete this.");
  if (job.state === "done") {
    const outputs =
      gen.provider === "demo"
        ? demoOutputs(gen)
        : (backends[gen.modelId]?.urls(job.data) ?? []).map((url) => ({ url, type: gen.kind }));
    if (outputs.length === 0) return fail(gen, "The model finished but returned nothing. It may have been filtered.");
    return (
      (await store.patchGeneration(gen.id, {
        status: "done",
        outputs,
        completedAt: new Date().toISOString(),
      })) ?? gen
    );
  }
  if (job.state !== gen.status) {
    return (await store.patchGeneration(gen.id, { status: job.state })) ?? gen;
  }
  return gen;
}

/** Strips provider internals before a generation is sent to the browser. */
export function publicGeneration(g: Generation) {
  return {
    id: g.id,
    take: g.take,
    toolId: g.toolId,
    modelId: g.modelId,
    kind: g.kind,
    params: g.params,
    status: g.status,
    outputs: g.outputs,
    cost: g.cost,
    refunded: Boolean(g.refunded),
    error: g.error,
    createdAt: g.createdAt,
    completedAt: g.completedAt,
  };
}
export type PublicGeneration = ReturnType<typeof publicGeneration>;
