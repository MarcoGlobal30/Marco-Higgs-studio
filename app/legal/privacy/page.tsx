import type { Metadata } from "next";
import { brand } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy (draft)" };

export default function PrivacyPage() {
  return (
    <>
      <h1 className="display text-5xl mb-2">Privacy policy</h1>
      <p className="hint mb-6">Draft. Last updated [date].</p>

      <p>
        This explains what {brand.company} collects when you use {brand.name}, why, and what you can do about
        it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account:</strong> your name, email address and a scrambled (hashed) version of your password.
          We never store the password itself.
        </li>
        <li>
          <strong>What you make:</strong> your prompts, the images you upload and the images and videos you
          generate.
        </li>
        <li>
          <strong>Credits and payments:</strong> your balance and a record of purchases and spending. Card
          details go straight to Stripe; we never see or store them.
        </li>
        <li>
          <strong>Technical:</strong> your IP address, used briefly to limit abuse such as repeated login attempts.
        </li>
      </ul>

      <h2>Why</h2>
      <ul>
        <li>To run your account, generate what you ask for and keep your credit balance correct.</li>
        <li>To take payments and keep records the law requires.</li>
        <li>To prevent abuse and enforce the acceptable use policy.</li>
      </ul>
      <p>[Name the legal basis for each, if GDPR or similar law applies to you.]</p>

      <h2>Who we share it with</h2>
      <p>Only the services needed to run {brand.name}:</p>
      <ul>
        <li>The AI model provider [fal.ai], which receives your prompts and uploads to produce results.</li>
        <li>Stripe, for payments.</li>
        <li>Our database and hosting providers [MongoDB Atlas, host name].</li>
      </ul>
      <p>We don&apos;t sell your data or use it for advertising. [Confirm whether providers may train on inputs.]</p>

      <h2>Cookies</h2>
      <p>
        We use one cookie to keep you logged in. It is necessary for the site to work. We don&apos;t use
        advertising or tracking cookies. [Update this if you add analytics.]
      </p>

      <h2>How long we keep it</h2>
      <p>
        Account data is kept while your account is open. Generated files are kept for [period]. Payment records
        are kept for [period required by tax law].
      </p>

      <h2>Your choices</h2>
      <p>
        You can delete individual results from your gallery at any time. To see, correct, export or delete your
        data, write to <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>. [List the rights that
        apply where you operate, and how to complain to a regulator.]
      </p>

      <h2>Contact</h2>
      <p>
        {brand.company}, [address]. Email <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>.
      </p>
    </>
  );
}
