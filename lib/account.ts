// Server-side account steps shared by the auth routes.

import type { NextRequest } from "next/server";
import { linkToken } from "./auth";
import { billing, brand } from "./config";
import { siteUrl } from "./http";
import { mailMode, sendMail } from "./mail";
import { getStore, type User } from "./store";

/**
 * Locally, with no mail key, the link is handed back to the page so the flow
 * can be tried without an inbox. Never in production.
 */
const devLink = (link: string) => (mailMode() === "log" ? link : undefined);

/** Free credits wait for a confirmed address whenever real email is connected. */
export const bonusNeedsVerifiedEmail = () => mailMode() === "resend";

/** Gives the sign-up bonus. Safe to call twice: it only ever applies once per account. */
export async function grantSignupBonus(user: User): Promise<User> {
  if (billing.signupBonus <= 0) return user;
  const store = await getStore();
  const updated = await store.addCredits(user.id, billing.signupBonus, {
    reason: "signup_bonus",
    uniqueRef: user.id,
  });
  return updated ?? (await store.userById(user.id)) ?? user;
}

export async function sendVerification(req: NextRequest, user: User): Promise<string | undefined> {
  const link = `${siteUrl(req)}/verify?token=${await linkToken("verify", user)}`;
  const bonus =
    bonusNeedsVerifiedEmail() && billing.signupBonus > 0
      ? [`Your ${billing.signupBonus} free credits are added as soon as you do.`]
      : [];
  await sendMail(user.email, `Confirm your email for ${brand.name}`, [
    `Hi ${user.name},`,
    "",
    "Confirm this address by opening the link below. It works for 3 days.",
    ...bonus,
    "",
    link,
    "",
    "If you didn't create this account, ignore this email.",
  ]);
  return devLink(link);
}

export async function sendReset(req: NextRequest, user: User): Promise<string | undefined> {
  const link = `${siteUrl(req)}/reset?token=${await linkToken("reset", user)}`;
  await sendMail(user.email, `Reset your ${brand.name} password`, [
    `Hi ${user.name},`,
    "",
    "Open the link below to choose a new password. It works once, for 1 hour.",
    "",
    link,
    "",
    "If you didn't ask for this, ignore this email. Your password stays the same.",
  ]);
  return devLink(link);
}

/** Marks the address confirmed and releases the sign-up bonus. */
export async function markVerified(user: User): Promise<User> {
  const store = await getStore();
  if (!user.emailVerified) await store.patchUser(user.id, { emailVerified: true });
  return grantSignupBonus({ ...user, emailVerified: true });
}
