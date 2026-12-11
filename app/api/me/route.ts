import { currentUser, publicUser } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { mailMode } from "@/lib/mail";
import { demoMode } from "@/lib/providers";

export const GET = handle(async () => {
  const user = await currentUser();
  return json({
    user: user ? publicUser(user) : null,
    demo: demoMode(),
    payments: Boolean(process.env.STRIPE_SECRET_KEY),
    /** Email works here (really sent, or printed in the terminal locally). */
    mail: mailMode() !== "off",
    /** Free sign-up credits wait for a confirmed address. */
    bonusOnVerify: mailMode() === "resend",
  });
});
