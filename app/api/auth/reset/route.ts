import { z } from "zod";
import { markVerified, notifyPasswordChanged } from "@/lib/account";
import { hashPassword, publicUser, startSession, userFromLink } from "@/lib/auth";
import { handle, json, rateLimit } from "@/lib/http";
import { getStore } from "@/lib/store";

const schema = z.object({
  token: z.string().min(1).max(2000),
  password: z
    .string()
    .min(8, "Use at least 8 characters for your password.")
    .max(200, "That password is too long."),
});

export const POST = handle(async (req) => {
  rateLimit(req, "reset", 10, 60 * 60 * 1000);
  const { token, password } = schema.parse(await req.json());
  const user = await userFromLink("reset", token);

  // Changing the hash also kills this link, and the timestamp signs out every
  // other device. The new session below starts after it.
  await (await getStore()).patchUser(user.id, {
    passwordHash: await hashPassword(password),
    passwordChangedAt: new Date().toISOString(),
  });
  // Opening an emailed link proves the address too.
  const updated = await markVerified(user);
  await startSession(user.id);
  await notifyPasswordChanged(user);
  return json({ user: publicUser(updated) });
});
