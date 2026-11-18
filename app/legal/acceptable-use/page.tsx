import type { Metadata } from "next";
import { brand } from "@/lib/config";

export const metadata: Metadata = { title: "Acceptable use (draft)" };

export default function AcceptableUsePage() {
  return (
    <>
      <h1 className="display text-5xl mb-2">Acceptable use</h1>
      <p className="hint mb-6">Draft. Last updated [date].</p>

      <p>
        These rules apply to everything you type, upload or generate on {brand.name}. Prompts are checked
        before they run, and the model providers apply their own filters as well.
      </p>

      <h2>Never allowed</h2>
      <ul>
        <li>Any sexual or sexualised content involving minors, or anyone who appears to be a minor.</li>
        <li>Sexual or intimate images of a real person without their consent.</li>
        <li>
          Realistic images or video of real people designed to deceive, such as fake events, fake endorsements or
          political disinformation.
        </li>
        <li>Content that harasses, threatens or incites violence or hatred against people or groups.</li>
        <li>Content that promotes self-harm, terrorism or serious crime.</li>
        <li>Content that breaks the law where you live or where it will be published.</li>
      </ul>

      <h2>Respect other people&apos;s rights</h2>
      <ul>
        <li>Only upload photos you took or have permission to use.</li>
        <li>Don&apos;t use another person&apos;s likeness commercially without their permission.</li>
        <li>Don&apos;t generate copies of trademarks, logos or characters to pass off as the original.</li>
      </ul>

      <h2>Use the service fairly</h2>
      <ul>
        <li>Don&apos;t try to get around the prompt checks or provider filters.</li>
        <li>Don&apos;t create several accounts to collect free credits.</li>
        <li>Don&apos;t scrape, overload or attack the service.</li>
      </ul>

      <h2>Labelling</h2>
      <p>
        When you publish generated work where people could mistake it for real footage, say that it was made
        with AI. [Check disclosure rules where you operate, such as the EU AI Act.]
      </p>

      <h2>What happens if rules are broken</h2>
      <p>
        We may block prompts, remove content and suspend or close accounts, without refunding credits used. We
        report child sexual abuse material to the relevant authorities. [Add the reporting body.]
      </p>

      <h2>Report a problem</h2>
      <p>
        If you see content that breaks these rules, email{" "}
        <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>.
      </p>
    </>
  );
}
