"use client";

import Link from "next/link";
import { useState } from "react";
import { api, message } from "@/lib/client";
import type { Pack } from "@/lib/config";
import { useSession } from "./session";

export function BuyButton({ pack }: { pack: Pack }) {
  const { user, loading, payments } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (loading) return <span className="btn btn-small invisible">Buy</span>;
  if (!user) {
    return (
      <Link href="/signup?next=%2Fpricing" className="btn btn-small">
        Sign up to buy
      </Link>
    );
  }

  async function buy() {
    setBusy(true);
    setError(undefined);
    try {
      const { url } = await api<{ url: string }>("/api/checkout", { body: { packId: pack.id } });
      window.location.assign(url);
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start sm:items-end gap-1">
      <button type="button" className="btn btn-small btn-primary" disabled={busy || !payments} onClick={buy}>
        {busy ? "Opening checkout…" : `Buy ${pack.name}`}
      </button>
      {error ? (
        <span className="hint text-tally" role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}

/** Shown once above the packs table when Stripe isn't connected. */
export function PaymentsNotice() {
  const { payments, loading } = useSession();
  if (loading || payments) return null;
  return <p className="notice mb-6">Payments aren&apos;t switched on yet, so packs can&apos;t be bought right now.</p>;
}
