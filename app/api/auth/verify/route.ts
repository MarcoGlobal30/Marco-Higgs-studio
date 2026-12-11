import { z } from "zod";
import { markVerified } from "@/lib/account";
import { currentUser, publicUser, userFromLink } from "@/lib/auth";
import { handle, json, rateLimit } from "@/lib/http";

// Confirms an address from the emailed link. Works logged out too, since
// people often open mail on a different device.
export const POST = handle(async (req) => {
  rateLimit(req, "verify", 20, 60 * 60 * 1000);
  const { token } = z.object({ token: z.string().min(1).max(2000) }).parse(await req.json());
  const user = await markVerified(await userFromLink("verify", token));
  const me = await currentUser();
  return json({ ok: true, user: me?.id === user.id ? publicUser(user) : null });
});
