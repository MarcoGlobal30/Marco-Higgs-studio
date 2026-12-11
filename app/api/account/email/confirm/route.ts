import { z } from "zod";
import { grantSignupBonus, notifyEmailChanged } from "@/lib/account";
import { emailChangeFromLink } from "@/lib/auth";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { getStore } from "@/lib/store";

// Finishes a change of address from the link sent to the new address. The
// link is signed for one account and one address, so it works logged out.
export const POST = handle(async (req) => {
  rateLimit(req, "email-confirm", 20, 60 * 60 * 1000);
  const { token } = z.object({ token: z.string().min(1).max(2000) }).parse(await req.json());
  const { user, email } = await emailChangeFromLink(token);
  if (!(await (await getStore()).changeEmail(user.id, email))) {
    throw new HttpError(409, "Another account already uses that address.");
  }
  await grantSignupBonus(user); // the new address is confirmed
  await notifyEmailChanged(user, email);
  return json({ ok: true });
});
