import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { HttpError } from "./http";
import { getStore, type User } from "./store";

const COOKIE = "studio_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 24) return new TextEncoder().encode(value);
  if (process.env.NODE_ENV === "production") {
    throw new HttpError(500, "Setup incomplete: AUTH_SECRET is missing or shorter than 24 characters.");
  }
  return new TextEncoder().encode("local-development-secret-not-for-production");
}

export const hashPassword = (password: string) => bcrypt.hash(password, 11);
export const checkPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

export async function startSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    // Emailed link tokens carry a purpose and are never a login.
    if (!payload.sub || payload.p !== undefined) return null;
    const user = await (await getStore()).userById(payload.sub);
    // A password reset signs out every session started before it.
    if (user?.passwordChangedAt && payload.iat !== undefined) {
      if (payload.iat < Math.floor(Date.parse(user.passwordChangedAt) / 1000)) return null;
    }
    return user;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Log in to continue.");
  return user;
}

export async function requireOwner(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "owner") throw new HttpError(403, "This area is for the site owner.");
  return user;
}

/** The parts of a user that are safe to send to the browser. */
export function publicUser(u: User) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    credits: u.credits,
    role: u.role,
    emailVerified: Boolean(u.emailVerified),
  };
}

// --- Emailed links ----------------------------------------------------------
// Signed, short-lived tokens. Nothing is stored: each one carries a mark of
// the state it was made for, so a reset link dies once the password changes
// and a confirm link dies if the address does.

export type LinkPurpose = "verify" | "reset" | "email";

const mark = (purpose: LinkPurpose, u: User) =>
  createHash("sha256")
    .update(purpose === "reset" ? u.passwordHash : u.email)
    .digest("hex")
    .slice(0, 24);

export async function linkToken(purpose: LinkPurpose, user: User, newEmail?: string): Promise<string> {
  return new SignJWT({ p: purpose, m: mark(purpose, user), ...(newEmail ? { e: newEmail } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(purpose === "reset" ? "1h" : "3d")
    .sign(secret());
}

/** The user a link was made for. Throws when it is expired, used or not ours. */
export async function userFromLink(purpose: LinkPurpose, token: string): Promise<User> {
  return (await readLink(purpose, token)).user;
}

/** The account and the new address carried by a change-of-email link. */
export async function emailChangeFromLink(token: string): Promise<{ user: User; email: string }> {
  const { user, payload } = await readLink("email", token);
  if (typeof payload.e !== "string") {
    throw new HttpError(400, "This link has expired or was already used. Ask for a new one.");
  }
  return { user, email: payload.e };
}

async function readLink(purpose: LinkPurpose, token: string) {
  const stale = new HttpError(400, "This link has expired or was already used. Ask for a new one.");
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] }));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw stale;
  }
  if (payload.p !== purpose || !payload.sub) throw stale;
  const user = await (await getStore()).userById(payload.sub);
  if (!user || payload.m !== mark(purpose, user)) throw stale;
  return { user, payload };
}
export type PublicUser = ReturnType<typeof publicUser>;
