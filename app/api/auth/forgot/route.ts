import { z } from "zod";
import { sendReset } from "@/lib/account";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { mailMode } from "@/lib/mail";
import { getStore } from "@/lib/store";

const schema = z.object({ email: z.email("Enter a valid email address.").max(200) });

export const POST = handle(async (req) => {
  rateLimit(req, "forgot", 5, 60 * 60 * 1000);
  const { email } = schema.parse(await req.json());
  if (mailMode() === "off") {
    throw new HttpError(503, "Password reset by email isn't set up yet. Contact support instead.");
  }
  const user = await (await getStore()).userByEmail(email.toLowerCase());
  // Same answer whether or not the account exists, so this can't be used to
  // find out who has one.
  let devLink: string | undefined;
  if (user) {
    try {
      devLink = await sendReset(req, user);
    } catch (e) {
      console.error(e);
    }
  }
  return json({ ok: true, devLink });
});
