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

/** Sends the confirm link for a change of address to the NEW address. */
export async function sendEmailChange(req: NextRequest, user: User, email: string): Promise<string | undefined> {
  const link = `${siteUrl(req)}/verify?change=1&token=${await linkToken("email", user, email)}`;
  await sendMail(email, `Confirm your new email for ${brand.name}`, [
    `Hi ${user.name},`,
    "",
    `Open the link below to move your ${brand.name} account from ${user.email} to this address. It works for 3 days.`,
    "",
    link,
    "",
    "If you didn't ask for this, ignore this email. Nothing changes.",
  ]);
  return devLink(link);
}

/** Tells the old address that the account moved. Never blocks the change. */
export async function notifyEmailChanged(user: User, email: string): Promise<void> {
  try {
    await sendMail(user.email, `Your ${brand.name} email was changed`, [
      `Hi ${user.name},`,
      "",
      `Your account now uses ${email} to log in.`,
      `If you didn't do this, write to ${brand.supportEmail} straight away.`,
    ]);
  } catch (e) {
    console.error(e);
  }
}

/** Tells the account that its password changed. Never blocks the change. */
export async function notifyPasswordChanged(user: User): Promise<void> {
  if (mailMode() === "off") return;
  try {
    await sendMail(user.email, `Your ${brand.name} password was changed`, [
      `Hi ${user.name},`,
      "",
      "Your password was just changed and other devices were logged out.",
      `If you didn't do this, reset it from the login page and write to ${brand.supportEmail}.`,
    ]);
  } catch (e) {
    console.error(e);
  }
}
