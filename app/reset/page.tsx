import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/Recover";

export const metadata: Metadata = { title: "New password", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<p className="wrap py-16 hint">Loading…</p>}>
      <ResetForm />
    </Suspense>
  );
}
