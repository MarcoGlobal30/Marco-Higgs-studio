import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hashPassword, publicUser, startSession } from "@/lib/auth";
import { billing } from "@/lib/config";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { getStore } from "@/lib/store";

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(60, "That name is too long."),
  email: z.email("Enter a valid email address.").max(200),
  password: z
    .string()
    .min(8, "Use at least 8 characters for your password.")
    .max(200, "That password is too long."),
});

export const POST = handle(async (req) => {
  rateLimit(req, "signup", 8, 60 * 60 * 1000);
  const body = schema.parse(await req.json());
  const store = await getStore();

  // Local convenience only: with no OWNER_KEY set and outside production,
  // the first account becomes the owner. In production, owner access is
  // always claimed with OWNER_KEY from the account page.
  const firstLocalUser =
    process.env.NODE_ENV !== "production" &&
    !process.env.OWNER_KEY &&
    (await store.countUsers()) === 0;

  const user = await store.createUser({
    id: randomUUID(),
    email: body.email.toLowerCase(),
    name: body.name,
    passwordHash: await hashPassword(body.password),
    credits: 0,
    role: firstLocalUser ? "owner" : "user",
    takes: 0,
    createdAt: new Date().toISOString(),
  });
  if (!user) throw new HttpError(409, "An account with this email already exists. Log in instead.");

  const withBonus =
    billing.signupBonus > 0
      ? await store.addCredits(user.id, billing.signupBonus, { reason: "signup_bonus" })
      : user;

  await startSession(user.id);
  return json({ user: publicUser(withBonus ?? user) });
});
