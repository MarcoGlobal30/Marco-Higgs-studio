import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { HttpError, handle, json } from "@/lib/http";
import { getStore } from "@/lib/store";

const schema = z.object({
  userId: z.string(),
  credits: z
    .number("Enter a number of credits.")
    .int("Use a whole number of credits.")
    .min(-100000)
    .max(100000)
    .refine((n) => n !== 0, "Enter a number other than zero."),
});

export const POST = handle(async (req) => {
  const owner = await requireOwner();
  const { userId, credits } = schema.parse(await req.json());
  const updated = await (await getStore()).addCredits(userId, credits, {
    reason: "admin_grant",
    note: `By ${owner.email}`,
  });
  if (!updated) {
    throw new HttpError(400, "That didn't apply. The account may not have that many credits to remove.");
  }
  return json({ credits: updated.credits });
});
