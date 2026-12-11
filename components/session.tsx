"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PublicUser } from "@/lib/auth";
import { api } from "@/lib/client";

interface Session {
  user: PublicUser | null;
  /** True until the first check with the server has finished. */
  loading: boolean;
  /** No model key is connected: results are placeholder art. */
  demo: boolean;
  /** Stripe is connected. */
  payments: boolean;
  /** Email works on this site. */
  mail: boolean;
  /** Free sign-up credits wait for a confirmed address. */
  bonusOnVerify: boolean;
  refresh: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
  setCredits: (credits: number) => void;
}

const Ctx = createContext<Session | null>(null);

type Me = { user: PublicUser | null; demo: boolean; payments: boolean; mail: boolean; bonusOnVerify: boolean };

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me>({ user: null, demo: false, payments: false, mail: false, bonusOnVerify: false });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/me"));
    } catch {
      // Leave the last known state in place.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await refresh();
    })();
  }, [refresh]);

  const value = useMemo<Session>(
    () => ({
      ...me,
      loading,
      refresh,
      setUser: (user) => setMe((m) => ({ ...m, user })),
      setCredits: (credits) => setMe((m) => (m.user ? { ...m, user: { ...m.user, credits } } : m)),
    }),
    [me, loading, refresh],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
