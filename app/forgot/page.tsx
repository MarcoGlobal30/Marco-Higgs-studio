import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotForm } from "@/components/Recover";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<p className="wrap py-16 hint">Loading…</p>}>
      <ForgotForm />
    </Suspense>
  );
}
