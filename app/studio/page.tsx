import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <Suspense fallback={<p className="wrap py-16 hint">Loading…</p>}>
      <Studio />
    </Suspense>
  );
}
