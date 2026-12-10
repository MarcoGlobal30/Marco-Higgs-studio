"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatCredits } from "@/lib/client";
import { brand } from "@/lib/config";
import { useSession } from "./session";

export function Nav() {
  const { user, loading } = useSession();
  const path = usePathname();

  const links = [
    { href: "/studio", label: "Studio" },
    { href: "/gallery", label: "Gallery" },
    { href: "/pricing", label: "Pricing" },
    ...(user?.role === "owner" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  const linkRow = links.map((l) => {
    const active = path === l.href;
    return (
      <Link
        key={l.href}
        href={l.href}
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-11 items-center px-3 rounded-md text-[0.9375rem] font-medium ${
          active ? "bg-ink text-white" : "hover:bg-ink/10"
        }`}
      >
        {l.label}
      </Link>
    );
  });

  return (
    <header className="border-b border-line bg-cyc">
      <div className="wrap flex items-center gap-2 sm:gap-4 h-16">
        <Link
          href="/"
          className="wordmark inline-flex min-h-11 items-center text-[1.375rem] leading-none"
          aria-label={`${brand.name} home`}
        >
          {brand.name}
        </Link>
        <nav className="hidden md:flex items-center gap-1 ml-4" aria-label="Main">
          {linkRow}
        </nav>
        <div className="ml-auto flex items-center gap-2 min-h-11">
          {loading ? null : user ? (
            <Link href="/account" className="btn btn-small max-md:min-h-11 num" title="Your account">
              {user.role === "owner" ? "Owner, unlimited" : `${formatCredits(user.credits)} credits`}
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-small max-md:min-h-11 btn-quiet">
                Log in
              </Link>
              <Link href="/signup" className="btn btn-small max-md:min-h-11 btn-primary">
                <span className="sm:hidden">Sign up</span>
                <span className="hidden sm:inline">Start creating</span>
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="md:hidden wrap flex gap-1 pb-2 overflow-x-auto" aria-label="Main">
        {linkRow}
      </nav>
    </header>
  );
}
