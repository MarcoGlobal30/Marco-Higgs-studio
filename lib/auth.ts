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
    if (!payload.sub) return null;
    return (await getStore()).userById(payload.sub);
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
  return { id: u.id, email: u.email, name: u.name, credits: u.credits, role: u.role };
}
export type PublicUser = ReturnType<typeof publicUser>;
