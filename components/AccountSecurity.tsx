"use client";

import { useState } from "react";
import { api, message } from "@/lib/client";
import { DevLink } from "./Recover";
import { useSession } from "./session";

function PasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    setBusy(true);
    setError(undefined);
    setSaved(false);
    try {
      await api("/api/account/password", {
        body: { current: form.get("current"), password: form.get("password") },
      });
      el.reset();
      setSaved(true);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 max-w-md">
      <div>
        <label htmlFor="pw-current" className="label">
          Current password
        </label>
        <input id="pw-current" name="current" type="password" className="field" autoComplete="current-password" required />
      </div>
      <div>
        <label htmlFor="pw-new" className="label">
          New password
        </label>
        <input
          id="pw-new"
          name="password"
          type="password"
          className="field"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <p className="hint mt-1">At least 8 characters. Other devices are logged out when you save it.</p>
      </div>
      {error ? (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="notice" role="status">
          Password changed.
        </p>
      ) : null}
      <button type="submit" className="btn self-start" disabled={busy}>
        {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

function EmailForm() {
  const { mail } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<{ email: string; devLink?: string }>();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    const email = String(form.get("email") ?? "");
    setBusy(true);
    setError(undefined);
    setSent(undefined);
    try {
      const r = await api<{ devLink?: string }>("/api/account/email", {
        body: { email, password: form.get("password") },
      });
      el.reset();
      setSent({ email, devLink: r.devLink });
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (!mail) return <p className="hint max-w-md">Changing your email isn&apos;t available yet. Contact support instead.</p>;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 max-w-md">
      <div>
        <label htmlFor="em-new" className="label">
          New email
        </label>
        <input id="em-new" name="email" type="email" className="field" autoComplete="email" required />
      </div>
      <div>
        <label htmlFor="em-password" className="label">
          Your password
        </label>
        <input id="em-password" name="password" type="password" className="field" autoComplete="current-password" required />
        <p className="hint mt-1">Your email changes after you open the link we send to the new address.</p>
      </div>
      {error ? (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {sent ? (
        <div className="notice" role="status">
          <p>
            We sent a link to <span className="break-all">{sent.email}</span>. It works for 3 days.
          </p>
          <DevLink href={sent.devLink} />
        </div>
      ) : null}
      <button type="submit" className="btn self-start" disabled={busy}>
        {busy ? "Sending…" : "Send confirmation link"}
      </button>
    </form>
  );
}

export function AccountSecurity() {
  return (
    <>
      <section aria-labelledby="password-h" className="border-t border-line pt-8 mb-10">
        <h2 id="password-h" className="font-semibold text-lg mb-3">
          Password
        </h2>
        <PasswordForm />
      </section>
      <section aria-labelledby="email-h" className="border-t border-line pt-8 mb-10">
        <h2 id="email-h" className="font-semibold text-lg mb-3">
          Email
        </h2>
        <EmailForm />
      </section>
    </>
  );
}
