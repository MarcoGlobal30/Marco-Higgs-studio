import { publicUser, requireOwner } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { mailMode } from "@/lib/mail";
import { demoMode } from "@/lib/providers";
import { getStore } from "@/lib/store";

export const GET = handle(async () => {
  await requireOwner();
  const store = await getStore();
  const [stats, users, counts] = await Promise.all([
    store.stats(),
    store.listUsers(200),
    store.generationCounts(),
  ]);
  return json({
    setup: {
      database: store.kind === "mongo",
      models: !demoMode(),
      payments: Boolean(process.env.STRIPE_SECRET_KEY),
      webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
      authSecret: (process.env.AUTH_SECRET?.length ?? 0) >= 24,
      ownerKey: Boolean(process.env.OWNER_KEY),
      email: mailMode() === "resend",
    },
    stats,
    users: users.map((u) => ({
      ...publicUser(u),
      createdAt: u.createdAt,
      generations: counts[u.id] ?? 0,
    })),
  });
});
