import type { Metadata } from "next";
import Link from "next/link";
import { billing, brand } from "@/lib/config";

export const metadata: Metadata = { title: "Terms (draft)" };

export default function TermsPage() {
  return (
    <>
      <h1 className="display text-5xl mb-2">Terms of service</h1>
      <p className="hint mb-6">Draft. Last updated [date].</p>

      <p>
        These terms are an agreement between you and {brand.company} (&quot;we&quot;) about your use of {brand.name}.
        By creating an account you accept them.
      </p>

      <h2>1. Your account</h2>
      <ul>
        <li>You must be at least [18] years old to use {brand.name}.</li>
        <li>Keep your password private. You are responsible for what happens under your account.</li>
        <li>One person per account. Don&apos;t create accounts to collect extra free credits.</li>
      </ul>

      <h2>2. Credits</h2>
      <ul>
        <li>Generations are paid for with credits. The studio shows the price before you generate.</li>
        <li>
          New accounts receive {billing.signupBonus} free credits. Free credits have no cash value.
        </li>
        <li>Credit packs are one-off purchases, processed by Stripe. Credits don&apos;t expire [confirm].</li>
        <li>If a generation fails, its credits are returned to your balance automatically.</li>
        <li>
          Purchased credits are [non-refundable once any have been used / refundable within 14 days if unused].
          [Check consumer law in the countries you sell to.]
        </li>
        <li>We may change credit prices for future purchases. Credits you already hold keep working.</li>
      </ul>

      <h2>3. What you make</h2>
      <ul>
        <li>
          As between you and us, you own the images and videos you generate, subject to these terms and the
          terms of the model providers we use. [Check each provider&apos;s output licence.]
        </li>
        <li>
          You give us permission to store and process your prompts, uploads and results to run the service.
        </li>
        <li>
          Only upload images you have the right to use. AI output may resemble existing works; you are
          responsible for how you use it.
        </li>
        <li>
          Generated files are kept for [period]. Download anything you want to keep.
        </li>
      </ul>

      <h2>4. Acceptable use</h2>
      <p>
        You must follow the <Link href="/legal/acceptable-use">acceptable use policy</Link>. We may refuse
        prompts, remove content and suspend accounts that break it, without refunding credits used.
      </p>

      <h2>5. The service</h2>
      <ul>
        <li>
          {brand.name} relies on third-party AI models. Results vary, and models may change or be withdrawn.
        </li>
        <li>We provide the service &quot;as is&quot; and don&apos;t promise it will always be available.</li>
        <li>
          To the extent the law allows, our total liability to you is limited to [the amount you paid us in the
          previous 12 months].
        </li>
      </ul>

      <h2>6. Ending your account</h2>
      <p>
        You can stop using {brand.name} at any time and ask us to delete your account by writing to{" "}
        <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>. We may suspend or close accounts that
        break these terms.
      </p>

      <h2>7. Changes and law</h2>
      <p>
        We may update these terms and will tell you about important changes. These terms are governed by the
        law of [country / state], and disputes go to the courts of [place].
      </p>

      <h2>8. Contact</h2>
      <p>
        {brand.company}, [address]. Email <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>.
      </p>
    </>
  );
}
