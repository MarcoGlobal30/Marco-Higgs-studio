import Stripe from "stripe";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { billing, brand } from "@/lib/config";
import { HttpError, handle, json, rateLimit, siteUrl } from "@/lib/http";

export const POST = handle(async (req) => {
  const user = await requireUser();
  rateLimit(req, `checkout:${user.id}`, 10, 60 * 1000);
  const { packId } = z.object({ packId: z.string() }).parse(await req.json());
  const pack = billing.packs.find((p) => p.id === packId);
  if (!pack) throw new HttpError(400, "That credit pack doesn't exist.");
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new HttpError(503, "Payments aren't switched on yet.");
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const base = siteUrl(req);
  // Prices are sent inline, so there is nothing to create in the Stripe dashboard.
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: billing.currency,
          unit_amount: Math.round(pack.price * 100),
          product_data: { name: `${brand.name} ${pack.name}: ${pack.credits.toLocaleString("en-US")} credits` },
        },
      },
    ],
    metadata: { userId: user.id, packId: pack.id },
    success_url: `${base}/account?purchase=success`,
    cancel_url: `${base}/pricing`,
  });
  return json({ url: session.url });
});
