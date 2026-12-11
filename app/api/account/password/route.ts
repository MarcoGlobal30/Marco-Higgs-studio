import { z } from "zod";
import { notifyPasswordChanged } from "@/lib/account";
import { checkPassword, hashPassword, requireUser, startSession } from "@/lib/auth";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { getStore } from "@/lib/store";

const schema = z.object({
  current: z.string().min(1, "Enter your current password.").max(200),
  password: z
    .string()
    .min(8, "Use at least 8 characters for your new password.")
    .max(200, "That password is too long."),
});

export const POST = handle(async (req) => {
  const user = await requireUser();
  rateLimit(req, "password", 10, 60 * 60 * 1000);
  const body = schema.parse(await req.json());
  if (!(await checkPassword(body.current, user.passwordHash))) {
    throw new HttpError(403, "Your current password isn't right.");
  }
  await (await getStore()).patchUser(user.id, {
    passwordHash: await hashPassword(body.password),
    passwordChangedAt: new Date().toISOString(),
  });
  // Other devices are signed out; this one gets a fresh session.
  await startSession(user.id);
  await notifyPasswordChanged(user);
  return json({ ok: true });
});
