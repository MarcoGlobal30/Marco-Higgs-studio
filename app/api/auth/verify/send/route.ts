import { sendVerification } from "@/lib/account";
import { requireUser } from "@/lib/auth";
import { handle, json, rateLimit } from "@/lib/http";

export const POST = handle(async (req) => {
  const user = await requireUser();
  if (user.emailVerified) return json({ ok: true, already: true });
  rateLimit(req, "verify-send", 5, 60 * 60 * 1000);
  return json({ ok: true, devLink: await sendVerification(req, user) });
});
