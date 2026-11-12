import { z } from "zod";
import { checkPassword, publicUser, startSession } from "@/lib/auth";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { getStore } from "@/lib/store";

const schema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(200),
});

export const POST = handle(async (req) => {
  rateLimit(req, "login", 10, 10 * 60 * 1000);
  const body = schema.parse(await req.json());
  const user = await (await getStore()).userByEmail(body.email.toLowerCase());
  // Same message either way, so the form can't be used to discover accounts.
  if (!user || !(await checkPassword(body.password, user.passwordHash))) {
    throw new HttpError(401, "That email and password don't match.");
  }
  await startSession(user.id);
  return json({ user: publicUser(user) });
});
