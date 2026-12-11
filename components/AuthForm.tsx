"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { api, message } from "@/lib/client";
import { billing } from "@/lib/config";
import { useSession } from "./session";

/** Only same-site paths, so `next` can't send people to another website. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/studio";
  return raw;
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const search = useSearchParams();
  const router = useRouter();
  const { setUser, bonusOnVerify } = useSession();
  const next = safeNext(search.get("next"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const signup = mode === "signup";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      const { user } = await api<{ user: PublicUser }>(`/api/auth/${mode}`, {
        body: Object.fromEntries(form.entries()),
      });
      setUser(user);
      router.replace(next);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  const other = `${signup ? "/login" : "/signup"}${search.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="wrap py-8 sm:py-14">
      <div className="max-w-md">
        <h1 className="display text-[clamp(3rem,12vw,4.5rem)] mb-3">{signup ? "Create an account" : "Log in"}</h1>
        <p className="lede mb-8">
          {signup
            ? billing.signupBonus > 0
              ? bonusOnVerify
                ? `Confirm your email and get ${billing.signupBonus} free credits. No card needed.`
                : `Start with ${billing.signupBonus} free credits. No card needed.`
              : "Pay per generation with credits. No subscription."
            : "Welcome back. Pick up where you left off."}
        </p>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate={false}>
          {signup ? (
            <div>
              <label htmlFor="name" className="label">
                Name
              </label>
              <input id="name" name="name" className="field" autoComplete="name" required maxLength={60} />
            </div>
          ) : null}
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input id="email" name="email" type="email" className="field" autoComplete="email" required />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="field"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={signup ? 8 : undefined}
              required
            />
            {signup ? (
              <p className="hint mt-1">At least 8 characters.</p>
            ) : (
              <p className="hint mt-1">
                <Link href="/forgot" className="link">
                  Forgot your password?
                </Link>
              </p>
            )}
          </div>
          {error ? (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "One moment…" : signup ? "Create account" : "Log in"}
          </button>
          {signup ? (
            <p className="hint">
              By creating an account you agree to the{" "}
              <Link href="/legal/terms" className="link">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/legal/acceptable-use" className="link">
                acceptable use policy
              </Link>
              .
            </p>
          ) : null}
        </form>
        <p className="mt-8">
          {signup ? "Already have an account? " : "New here? "}
          <Link href={other} className="link">
            {signup ? "Log in" : "Create an account"}
          </Link>
        </p>
      </div>
    </div>
  );
}
