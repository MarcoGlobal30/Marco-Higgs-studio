import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { publicUser, requireUser } from "@/lib/auth";
import { HttpError, handle, json, rateLimit } from "@/lib/http";
import { getStore } from "@/lib/store";

const digest = (s: string) => createHash("sha256").update(s).digest();

// Owner access is claimed by a logged-in account entering the OWNER_KEY you
// set on the server. It can't be claimed by signing up with a certain email,
// because emails aren't verified.
export const POST = handle(async (req) => {
  const user = await requireUser();
  rateLimit(req, "owner-claim", 5, 60 * 60 * 1000);
  const { key } = z.object({ key: z.string().min(1).max(500) }).parse(await req.json());

  const expected = process.env.OWNER_KEY;
  if (!expected) {
    throw new HttpError(400, "Owner access isn't set up yet. Add OWNER_KEY to the server settings first.");
  }
  if (!timingSafeEqual(digest(key), digest(expected))) {
    throw new HttpError(403, "That owner key isn't right.");
  }
  const store = await getStore();
  await store.setRole(user.id, "owner");
  return json({ user: publicUser({ ...user, role: "owner" }) });
});
