import type { NextRequest } from "next/server";
import Stripe from "stripe";
import { billing } from "@/lib/config";
import { json } from "@/lib/http";
import { getStore } from "@/lib/store";

// Stripe calls this after a payment. Point a webhook at
//   https://your-site/api/stripe/webhook
// for the events checkout.session.completed and
// checkout.session.async_payment_succeeded, then put its signing secret in
// STRIPE_WEBHOOK_SECRET.
export async function POST(req: NextRequest) {
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) return json({ error: "Payments are not configured." }, 503);

  let event: Stripe.Event;
  try {
    event = new Stripe(key).webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return json({ error: "Signature check failed." }, 400);
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object;
    const pack = billing.packs.find((p) => p.id === session.metadata?.packId);
    const userId = session.metadata?.userId;
    if (session.payment_status === "paid" && pack && userId) {
      // uniqueRef makes this safe if Stripe delivers the same event twice.
      await (await getStore()).addCredits(userId, pack.credits, {
        reason: "purchase",
        uniqueRef: session.id,
        note: `${pack.name} pack`,
      });
    }
  }
  return json({ received: true });
}
