import type { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { publicGeneration, refresh } from "@/lib/generations";
import { HttpError, handle, json } from "@/lib/http";
import { getStore } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle<Ctx>(async (_req: NextRequest, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const store = await getStore();
  const gen = await store.generation(id);
  if (!gen || gen.userId !== user.id) throw new HttpError(404, "That generation doesn't exist.");

  const fresh = await refresh(gen);
  // Send the balance too, so a refund shows up without a second request.
  const latest = fresh.status === "failed" ? await store.userById(user.id) : user;
  return json({ generation: publicGeneration(fresh), credits: latest?.credits ?? user.credits });
});

export const DELETE = handle<Ctx>(async (_req: NextRequest, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const removed = await (await getStore()).deleteGeneration(id, user.id);
  if (!removed) throw new HttpError(404, "That generation doesn't exist.");
  return json({ ok: true });
});
