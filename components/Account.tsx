"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { api, formatCredits, message } from "@/lib/client";
import { AccountSecurity } from "./AccountSecurity";
import { Gate } from "./Gate";
import { VerifyNotice } from "./Recover";
import { useSession } from "./session";

function OwnerKeyForm() {
  const { setUser } = useSession();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const { user } = await api<{ user: PublicUser }>("/api/owner/claim", { body: { key } });
      setUser(user);
      setKey("");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={claim} className="flex flex-col gap-3 max-w-md">
      <div>
        <label htmlFor="owner-key" className="label">
          Owner key
        </label>
        <input
          id="owner-key"
          type="password"
          className="field"
          autoComplete="off"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <p className="hint mt-1">Only for the site owner. It&apos;s the OWNER_KEY value set on the server.</p>
      </div>
      {error ? (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn self-start" disabled={busy || !key}>
        {busy ? "Checking…" : "Claim owner access"}
      </button>
    </form>
  );
}

function AccountInner() {
  const { user, refresh, setUser } = useSession();
  const router = useRouter();
  const purchased = useSearchParams().get("purchase") === "success";
  const [leaving, setLeaving] = useState(false);

  // After Stripe sends people back, the webhook may land a moment later.
  useEffect(() => {
    if (!purchased) return;
    const timers = [1500, 4000, 8000].map((ms) => setTimeout(refresh, ms));
    return () => timers.forEach(clearTimeout);
  }, [purchased, refresh]);

  async function logout() {
    setLeaving(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear the local session either way.
    }
    setUser(null);
    router.replace("/");
  }

  if (!user) return null;
  const owner = user.role === "owner";

  return (
    <div className="wrap py-6 sm:py-10">
      <div className="max-w-3xl">
        <h1 className="display text-5xl mb-6">Account</h1>
        {purchased ? (
          <p className="notice mb-6" role="status">
            Thanks for your purchase. Your credits appear here as soon as the payment is confirmed.
          </p>
        ) : null}

        <VerifyNotice className="mb-6" />

        <table className="sheet mb-10">
          <tbody>
            <tr>
              <th scope="row" className="!border-line !pb-[0.875rem] !pt-[0.875rem] w-28">
                Name
              </th>
              <td>{user.name}</td>
            </tr>
            <tr>
              <th scope="row" className="!border-line !pb-[0.875rem] !pt-[0.875rem]">
                Email
              </th>
              <td className="break-all">
                {user.email}
                {user.emailVerified ? <span className="hint"> · confirmed</span> : null}
              </td>
            </tr>
            <tr>
              <th scope="row" className="!border-line !pb-[0.875rem] !pt-[0.875rem]">
                Balance
              </th>
              <td className="num">
                {owner ? "Owner: unlimited, no credits used" : `${formatCredits(user.credits)} credits`}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="flex flex-wrap gap-3 mb-14">
          {owner ? (
            <Link href="/admin" className="btn btn-primary">
              Open admin
            </Link>
          ) : (
            <Link href="/pricing" className="btn btn-primary">
              Buy credits
            </Link>
          )}
          <Link href="/gallery" className="btn">
            Your gallery
          </Link>
          <button type="button" className="btn btn-quiet" onClick={logout} disabled={leaving}>
            {leaving ? "Logging out…" : "Log out"}
          </button>
        </div>

        <AccountSecurity />

        {owner ? null : (
          <section aria-labelledby="owner-h" className="border-t border-line pt-8">
            <h2 id="owner-h" className="font-semibold text-lg mb-3">
              Site owner
            </h2>
            <OwnerKeyForm />
          </section>
        )}
      </div>
    </div>
  );
}

export function Account() {
  return (
    <Gate what="your account">
      <AccountInner />
    </Gate>
  );
}
