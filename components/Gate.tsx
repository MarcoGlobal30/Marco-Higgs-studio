"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./session";

/** Renders children only for a logged-in user (and only the owner when `owner` is set). */
export function Gate({
  children,
  owner = false,
  what = "this page",
}: {
  children: React.ReactNode;
  owner?: boolean;
  what?: string;
}) {
  const { user, loading } = useSession();
  const path = usePathname();

  if (loading) return <p className="wrap py-16 hint">Loading…</p>;
  if (!user) {
    const next = encodeURIComponent(path + (typeof window !== "undefined" ? window.location.search : ""));
    return (
      <div className="wrap py-16">
        <div className="max-w-xl">
          <h1 className="display text-5xl mb-4">Log in first</h1>
          <p className="lede mb-6">You need an account to use {what}.</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/login?next=${next}`} className="btn">
              Log in
            </Link>
            <Link href={`/signup?next=${next}`} className="btn btn-primary">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    );
  }
  if (owner && user.role !== "owner") {
    return (
      <div className="wrap py-16">
        <div className="max-w-xl">
          <h1 className="display text-5xl mb-4">Owner only</h1>
          <p className="lede">This area is for the site owner.</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
