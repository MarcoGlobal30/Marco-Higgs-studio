"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { api, formatCredits, message } from "@/lib/client";
import { billing } from "@/lib/config";
import type { Stats } from "@/lib/store/types";
import { Gate } from "./Gate";

type Setup = Record<"database" | "models" | "payments" | "webhook" | "authSecret" | "ownerKey" | "email", boolean>;
type Row = PublicUser & { createdAt: string; generations: number };
type Overview = { setup: Setup; stats: Stats; users: Row[] };

const checklist: { key: keyof Setup; label: string; how: string }[] = [
  { key: "authSecret", label: "Login secret", how: "Set AUTH_SECRET (24+ characters)." },
  { key: "database", label: "Database", how: "Set MONGODB_URI. Until then data is a local file." },
  { key: "ownerKey", label: "Owner key", how: "Set OWNER_KEY, then claim it on the account page." },
  { key: "models", label: "Model provider", how: "Set FAL_KEY. Until then results are placeholder art." },
  { key: "payments", label: "Payments", how: "Set STRIPE_SECRET_KEY to sell credit packs." },
  { key: "webhook", label: "Payment webhook", how: "Set STRIPE_WEBHOOK_SECRET so purchases add credits." },
  {
    key: "email",
    label: "Email",
    how: "Set RESEND_API_KEY and MAIL_FROM. Needed for password resets and confirming addresses.",
  },
];

function Grant({ row, onDone }: { row: Row; onDone: (credits: number) => void }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function grant(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const r = await api<{ credits: number }>("/api/admin/grant", {
        body: { userId: row.id, credits: Number(amount) },
      });
      onDone(r.credits);
      setAmount("");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={grant} className="flex flex-wrap items-center gap-2">
      <label htmlFor={`grant-${row.id}`} className="sr-only">
        Credits to add to {row.email} (negative to remove)
      </label>
      <input
        id={`grant-${row.id}`}
        type="number"
        inputMode="numeric"
        step={1}
        className="field num !w-24 !py-2"
        placeholder="+100"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <button type="submit" className="btn btn-small" disabled={busy || !amount || Number(amount) === 0}>
        {busy ? "Saving…" : "Grant"}
      </button>
      {error ? (
        <span className="hint text-tally w-full" role="alert">
          {error}
        </span>
      ) : null}
    </form>
  );
}

function AdminInner() {
  const [data, setData] = useState<Overview>();
  const [error, setError] = useState<string>();

  const load = useCallback(() => {
    api<Overview>("/api/admin/overview")
      .then(setData)
      .catch((e) => setError(message(e)));
  }, []);
  useEffect(load, [load]);

  if (error)
    return (
      <div className="wrap py-10">
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      </div>
    );
  if (!data) return <p className="wrap py-16 hint">Loading…</p>;

  const { setup, stats, users } = data;
  const missing = checklist.filter((c) => !setup[c.key]).length;
  const usd = (credits: number) => `${billing.currencySymbol}${(credits * billing.providerUsdPerCredit).toFixed(2)}`;
  const totals: [string, string][] = [
    ["Accounts", formatCredits(stats.users)],
    ["Generations", formatCredits(stats.generations)],
    ["Finished", formatCredits(stats.done)],
    ["Failed", formatCredits(stats.failed)],
    ["Credits sold", formatCredits(stats.creditsSold)],
    ["Credits spent", formatCredits(stats.creditsSpent)],
    ["Credits granted", formatCredits(stats.creditsGranted)],
    ["Your own usage", `${formatCredits(stats.ownerListCost)} credits, about ${usd(stats.ownerListCost)}`],
  ];

  return (
    <div className="wrap py-6 sm:py-10">
      <h1 className="display text-5xl mb-8">Admin</h1>

      <section aria-labelledby="setup-h" className="max-w-3xl mb-14">
        <h2 id="setup-h" className="display text-3xl mb-1">
          Setup
        </h2>
        <p className="hint mb-4">
          {missing ? `${missing} of ${checklist.length} still to do. These are set on the server, never here.` : "Everything is connected."}
        </p>
        <table className="sheet sheet-stack">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Status</th>
              <th scope="col">How</th>
            </tr>
          </thead>
          <tbody>
            {checklist.map((c) => (
              <tr key={c.key}>
                <td className="font-semibold">{c.label}</td>
                <td data-label="Status">
                  {setup[c.key] ? "Done" : <span className="font-semibold">To do</span>}
                </td>
                <td data-label="How" className="text-soft">
                  {setup[c.key] ? "" : c.how}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="totals-h" className="mb-14">
        <h2 id="totals-h" className="display text-3xl mb-4">
          Totals
        </h2>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-line border border-line rounded-[10px] overflow-hidden">
          {totals.map(([k, v]) => (
            <div key={k} className="bg-paper p-4">
              <dt className="hint">{k}</dt>
              <dd className="num font-semibold text-lg mt-1">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="users-h">
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <h2 id="users-h" className="display text-3xl">
            Accounts
          </h2>
          <button type="button" className="btn btn-small btn-quiet ml-auto" onClick={load}>
            Refresh
          </button>
        </div>
        <table className="sheet sheet-stack">
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col">Joined</th>
              <th scope="col">Takes</th>
              <th scope="col">Credits</th>
              <th scope="col">Add or remove credits</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <span className="font-semibold">{u.name}</span>
                  {u.role === "owner" ? <span className="hint"> · owner</span> : null}
                  {u.emailVerified ? null : <span className="hint"> · email not confirmed</span>}
                  <span className="block hint break-all">{u.email}</span>
                </td>
                <td data-label="Joined" className="num whitespace-nowrap">
                  {new Date(u.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td data-label="Takes" className="num">
                  {u.generations}
                </td>
                <td data-label="Credits" className="num">
                  {u.role === "owner" ? "Unlimited" : formatCredits(u.credits)}
                </td>
                <td className="pt-2 sm:pt-[0.875rem]">
                  {u.role === "owner" ? null : (
                    <Grant
                      row={u}
                      onDone={(credits) => {
                        setData((d) => d && { ...d, users: d.users.map((x) => (x.id === u.id ? { ...x, credits } : x)) });
                        load(); // totals change too
                      }}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function Admin() {
  return (
    <Gate owner what="the admin panel">
      <AdminInner />
    </Gate>
  );
}
