import type { Metadata } from "next";
import { Suspense } from "react";
import { Account } from "@/components/Account";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="wrap py-16 hint">Loading…</p>}>
      <Account />
    </Suspense>
  );
}
