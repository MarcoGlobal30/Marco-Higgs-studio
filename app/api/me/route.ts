import { currentUser, publicUser } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { demoMode } from "@/lib/providers";

export const GET = handle(async () => {
  const user = await currentUser();
  return json({
    user: user ? publicUser(user) : null,
    demo: demoMode(),
    payments: Boolean(process.env.STRIPE_SECRET_KEY),
  });
});
