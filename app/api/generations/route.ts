import { requireUser } from "@/lib/auth";
import { publicGeneration, refresh } from "@/lib/generations";
import { handle, json } from "@/lib/http";
import { getStore } from "@/lib/store";

export const GET = handle(async (req) => {
  const user = await requireUser();
  const q = req.nextUrl.searchParams;
  const limit = Math.min(60, Math.max(1, Number(q.get("limit")) || 24));
  const before = q.get("before") ?? undefined;

  const store = await getStore();
  const page = await store.listGenerations(user.id, limit + 1, before);
  const items = await Promise.all(page.slice(0, limit).map(refresh));
  return json({
    generations: items.map(publicGeneration),
    more: page.length > limit,
  });
});
