import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmail } from "@/components/Recover";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<p className="wrap py-16 hint">Loading…</p>}>
      <VerifyEmail />
    </Suspense>
  );
}
