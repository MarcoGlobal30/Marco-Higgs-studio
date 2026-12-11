"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { api, message } from "@/lib/client";
import { billing } from "@/lib/config";
import { useSession } from "./session";

function Shell({ title, lede, children }: { title: string; lede: string; children: React.ReactNode }) {
  return (
    <div className="wrap py-8 sm:py-14">
      <div className="max-w-md">
        <h1 className="display text-[clamp(3rem,12vw,4.5rem)] mb-3">{title}</h1>
        <p className="lede mb-8">{lede}</p>
        {children}
      </div>
    </div>
  );
}

/** Shown only when the site runs locally without a mail key. */
export function DevLink({ href }: { href?: string }) {
  if (!href) return null;
  return (
    <p className="notice mt-4 break-all">
      No mail key is connected, so nothing was sent. Local testing only:{" "}
      <a className="link" href={href}>
        open the link
      </a>
      .
    </p>
  );
}

export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<{ email: string; devLink?: string }>();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "");
    setBusy(true);
    setError(undefined);
    try {
      const r = await api<{ devLink?: string }>("/api/auth/forgot", { body: { email } });
      setSent({ email, devLink: r.devLink });
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Shell title="Check your email" lede={`If ${sent.email} has an account, a reset link is on its way.`}>
        <p className="mb-6">The link works once, for 1 hour. Look in spam if it doesn&apos;t show up.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn btn-primary">
            Back to log in
          </Link>
          <button type="button" className="btn btn-quiet" onClick={() => setSent(undefined)}>
            Use another address
          </button>
        </div>
        <DevLink href={sent.devLink} />
      </Shell>
    );
  }

  return (
    <Shell title="Reset password" lede="Enter your account email and we'll send a link to choose a new password.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input id="email" name="email" type="email" className="field" autoComplete="email" required />
        </div>
        {error ? (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "One moment…" : "Send reset link"}
        </button>
      </form>
      <p className="mt-8">
        Remembered it?{" "}
        <Link href="/login" className="link">
          Log in
        </Link>
      </p>
    </Shell>
  );
}

function BadLink({ what }: { what: string }) {
  return (
    <Shell title="Link not valid" lede={`This ${what} link is missing or incomplete. Open it again from the email, or ask for a new one.`}>
      <Link href={what === "reset" ? "/forgot" : "/account"} className="btn btn-primary">
        {what === "reset" ? "Send a new link" : "Go to your account"}
      </Link>
    </Shell>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token");
  const router = useRouter();
  const { setUser } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (!token) return <BadLink what="reset" />;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    setBusy(true);
    setError(undefined);
    try {
      const { user } = await api<{ user: PublicUser }>("/api/auth/reset", { body: { token, password } });
      setUser(user);
      router.replace("/studio");
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <Shell title="New password" lede="Choose a new password. Other devices are logged out when you save it.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="password" className="label">
            New password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="field"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <p className="hint mt-1">At least 8 characters.</p>
        </div>
        {error ? (
          <div className="notice notice-error" role="alert">
            {error}{" "}
            <Link href="/forgot" className="link">
              Send a new link
            </Link>
          </div>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save password and log in"}
        </button>
      </form>
    </Shell>
  );
}

export function VerifyEmail() {
  const params = useSearchParams();
  const token = params.get("token");
  /** The link finishes a change of address instead of confirming the current one. */
  const change = params.get("change") === "1";
  const { user, refresh, bonusOnVerify } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);

  if (!token) return <BadLink what="confirmation" />;

  // A button, not an automatic call: mail scanners open links and would
  // otherwise use them up.
  async function confirm() {
    setBusy(true);
    setError(undefined);
    try {
      await api(change ? "/api/account/email/confirm" : "/api/auth/verify", { body: { token } });
      await refresh();
      setDone(true);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    const bonus = bonusOnVerify && billing.signupBonus > 0 ? ` Your ${billing.signupBonus} free credits are in your account.` : "";
    if (change) {
      return (
        <Shell title="Email changed" lede="Use the new address the next time you log in.">
          <Link href={user ? "/account" : "/login"} className="btn btn-primary">
            {user ? "Back to your account" : "Log in"}
          </Link>
        </Shell>
      );
    }
    return (
      <Shell title="Email confirmed" lede={`Thanks for confirming.${bonus}`}>
        <Link href={user ? "/studio" : "/login"} className="btn btn-primary">
          {user ? "Open the studio" : "Log in"}
        </Link>
      </Shell>
    );
  }

  return (
    <Shell
      title={change ? "Confirm your new email" : "Confirm your email"}
      lede={change ? "One tap and your account moves to this address." : "One tap and this address is confirmed."}
    >
      {error ? (
        <p className="notice notice-error mb-4" role="alert">
          {error} You can send a new link from your account page.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" onClick={confirm} disabled={busy}>
          {busy ? "Confirming…" : "Confirm email"}
        </button>
        {error ? (
          <Link href="/account" className="btn">
            Go to your account
          </Link>
        ) : null}
      </div>
    </Shell>
  );
}

/** Reminder for logged-in people who haven't confirmed their address. Renders nothing otherwise. */
export function VerifyNotice({
  className = "",
  onlyIfCreditsWait = false,
}: {
  className?: string;
  /** Show only when free credits are being held back until the address is confirmed. */
  onlyIfCreditsWait?: boolean;
}) {
  const { user, mail, bonusOnVerify } = useSession();
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string>();
  const [devLink, setDevLink] = useState<string>();

  if (!user || !mail || user.emailVerified) return null;
  if (onlyIfCreditsWait && !(bonusOnVerify && billing.signupBonus > 0 && user.role !== "owner")) return null;

  async function send() {
    setState("busy");
    setError(undefined);
    try {
      const r = await api<{ devLink?: string }>("/api/auth/verify/send", { method: "POST" });
      setDevLink(r.devLink);
      setState("sent");
    } catch (err) {
      setError(message(err));
      setState("idle");
    }
  }

  const why =
    bonusOnVerify && billing.signupBonus > 0
      ? `Confirm your email to get your ${billing.signupBonus} free credits.`
      : "Confirm your email so we know password reset links will reach you.";

  return (
    <div className={`notice ${className}`} role="status">
      <p>
        {why} We sent a link to <span className="break-all">{user.email}</span>.
      </p>
      <p className="mt-2">
        {state === "sent" ? (
          "Sent. Look in spam if it doesn't show up."
        ) : (
          <button type="button" className="link" onClick={send} disabled={state === "busy"}>
            {state === "busy" ? "Sending…" : "Send the link again"}
          </button>
        )}
      </p>
      {error ? (
        <p className="mt-2 text-tally" role="alert">
          {error}
        </p>
      ) : null}
      <DevLink href={devLink} />
    </div>
  );
}
