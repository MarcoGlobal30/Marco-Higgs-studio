import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <Suspense fallback={<p className="wrap py-16 hint">Loading…</p>}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
