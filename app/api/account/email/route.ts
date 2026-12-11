import { z } from "zod";
import { sendEmailChange } from "@/lib/account";
import { checkPassword, requireUser } from "@/lib/auth";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { mailMode } from "@/lib/mail";

const schema = z.object({
  email: z.email("Enter a valid email address.").max(200),
  password: z.string().min(1, "Enter your password.").max(200),
});

// Starts a change of address. Nothing changes until the link sent to the new
// address is opened, so a typo can't lock anyone out.
export const POST = handle(async (req) => {
  const user = await requireUser();
  rateLimit(req, "email-change", 5, 60 * 60 * 1000);
  const body = schema.parse(await req.json());
  const email = body.email.toLowerCase();
  if (mailMode() === "off") {
    throw new HttpError(503, "Changing your email isn't available yet. Contact support instead.");
  }
  if (!(await checkPassword(body.password, user.passwordHash))) {
    throw new HttpError(403, "That password isn't right.");
  }
  if (email === user.email) throw new HttpError(400, "That is already your email address.");
  // Whether the address is free is checked when the link is opened, so this
  // form can't be used to find out who has an account.
  return json({ ok: true, devLink: await sendEmailChange(req, user, email) });
});
