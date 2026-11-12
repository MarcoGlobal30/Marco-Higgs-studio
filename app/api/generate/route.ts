import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { findModel, findTool, normalize } from "@/lib/catalog";
import { backends } from "@/lib/catalog.server";
import { fail, publicGeneration } from "@/lib/generations";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { promptProblem } from "@/lib/policy";
import { DEMO_UPLOAD, provider, providerMessage } from "@/lib/providers";
import { getStore, type Generation } from "@/lib/store";

const schema = z.object({
  toolId: z.string(),
  modelId: z.string().optional(),
  prompt: z.string().max(2000, "Keep the prompt under 2,000 characters.").optional(),
  imageUrl: z.string().max(2000).optional(),
  aspect: z.string().optional(),
  duration: z.number().optional(),
  resolution: z.string().optional(),
  count: z.number().optional(),
  audio: z.boolean().optional(),
  scale: z.number().optional(),
  motion: z.string().optional(),
});

export const POST = handle(async (req) => {
  const user = await requireUser();
  rateLimit(req, `generate:${user.id}`, 20, 60 * 1000);
  const body = schema.parse(await req.json());

  const tool = findTool(body.toolId);
  if (!tool) throw new HttpError(400, "That tool doesn't exist.");
  const model = findModel(tool, body.modelId);
  const backend = backends[model.id];
  if (!backend) throw new HttpError(500, `No provider endpoint is set up for ${model.name}.`);

  const params = normalize(tool, model, body);
  const active = provider();

  if (tool.prompt === "required" && !params.prompt) {
    throw new HttpError(400, "Describe what you want to see.");
  }
  if (tool.image) {
    if (!params.imageUrl) throw new HttpError(400, "Add an image first.");
    const usable =
      /^https:\/\//.test(params.imageUrl) ||
      (active.name === "demo" &&
        (params.imageUrl === DEMO_UPLOAD || params.imageUrl.startsWith("/api/demo-art")));
    if (!usable) throw new HttpError(400, "That image can't be used. Upload it again.");
  }
  const problem = promptProblem(params.prompt);
  if (problem) throw new HttpError(400, problem);

  // Owner accounts generate without spending credits. The list price is
  // still recorded so you can see what your own usage would have cost.
  const listCost = model.credits(params);
  const cost = user.role === "owner" ? 0 : listCost;
  const store = await getStore();
  const id = randomUUID();

  if (cost > 0) {
    const charged = await store.addCredits(user.id, -cost, { reason: "generation", ref: id });
    if (!charged) {
      throw new HttpError(402, `This needs ${cost} credits and you have ${user.credits}.`);
    }
  }

  const gen: Generation = {
    id,
    userId: user.id,
    take: await store.nextTake(user.id),
    toolId: tool.id,
    modelId: model.id,
    kind: tool.kind,
    params,
    status: "queued",
    provider: active.name,
    endpoint: backend.endpoint,
    outputs: [],
    cost,
    listCost,
    createdAt: new Date().toISOString(),
  };
  await store.createGeneration(gen);

  try {
    const requestId = await active.submit(backend.endpoint, backend.input(params));
    const saved = await store.patchGeneration(id, { requestId });
    return json({ generation: publicGeneration(saved ?? { ...gen, requestId }) });
  } catch (e) {
    console.error(e);
    return json({ generation: publicGeneration(await fail(gen, providerMessage(e))) });
  }
});
