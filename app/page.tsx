import Link from "next/link";
import { StartPanel } from "@/components/landing/StartPanel";
import { findModel, findTool, normalize, priceFrom, tools, type Params } from "@/lib/catalog";
import { billing, brand } from "@/lib/config";

// The landing page holds no per-visitor data on the server: the session is
// read in the browser. Keep it that way, so the whole route stays static.
export const ensureStatic = "navigation";

const money = (n: number) =>
  `${billing.currencySymbol}${n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

/** What one run costs, straight from the catalog so it never drifts from the studio. */
function cost(toolId: string, modelId: string, params: Partial<Params> = {}): number | null {
  const tool = findTool(toolId);
  if (!tool) return null;
  const model = findModel(tool, modelId);
  return model.credits(normalize(tool, model, params));
}

const examples = [
  { what: "A quick draft still (FLUX Schnell)", credits: cost("text-to-image", "flux-schnell") },
  { what: "A detailed still at 1K (Nano Banana 2)", credits: cost("text-to-image", "nano-banana-2", { resolution: "1K" }) },
  { what: "A 5 second clip at 768p (MiniMax H3 Max)", credits: cost("text-to-video", "h3-max", { duration: 5, resolution: "768P" }) },
  { what: "A cut-out on transparency", credits: cost("remove-background", "bria-rmbg") },
].filter((e): e is { what: string; credits: number } => e.credits !== null);

const faq = [
  {
    q: "Do I need a subscription?",
    a: "No. You buy a pack of credits once, and each generation takes a few. The studio shows the exact cost before you press Generate.",
  },
  {
    q: "What happens if a generation fails?",
    a: "The credits it cost are returned to your balance.",
  },
  {
    q: "Can I start from my own photo?",
    a: "Yes. Image to video, edit image, upscale and remove background all start from a still you upload.",
  },
  ...(billing.signupBonus > 0
    ? [
        {
          q: "Can I try it before I pay?",
          a: `Yes. A new account starts with ${billing.signupBonus} credits, enough for a few draft stills.`,
        },
      ]
    : []),
];

export default function Home() {
  return (
    <>
      <StartPanel
        headline={
          <h1 className="display text-[clamp(3.25rem,9vw,6.5rem)]">
            {brand.headline.map((line) => (
              <span key={line} className="block text-balance">
                {line}
              </span>
            ))}
          </h1>
        }
      >
        <p className="lede">{brand.description}</p>
      </StartPanel>

      <section id="tools" className="wrap mt-20 md:mt-28" aria-labelledby="tools-title">
        <h2 id="tools-title" className="display text-[clamp(2.25rem,5vw,3.5rem)]">
          The tools
        </h2>
        <p className="lede mt-3">
          Every tool draws on the same credit balance. Each price is the cheapest way to run it.
        </p>
        <table className="sheet sheet-stack mt-8">
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">You give</th>
              <th scope="col">You get</th>
              <th scope="col" className="text-right">
                Cost
              </th>
            </tr>
          </thead>
          <tbody>
            {tools.map((t) => (
              <tr key={t.id}>
                <td>
                  <Link
                    href={`/studio?tool=${t.id}`}
                    className="inline-block py-3.5 -my-3.5 font-semibold hover:underline underline-offset-2"
                  >
                    {t.name}
                  </Link>
                  <span className="hint block">{t.models.map((m) => m.name).join(", ")}</span>
                </td>
                <td data-label="You give">{t.gives}</td>
                <td data-label="You get">{t.gets}</td>
                <td data-label="Cost" className="num sm:text-right whitespace-nowrap">
                  from {priceFrom(t)} {priceFrom(t) === 1 ? "credit" : "credits"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section
        className="wrap mt-20 md:mt-28 grid gap-x-12 gap-y-8 lg:grid-cols-2 lg:items-start"
        aria-labelledby="packs-title"
      >
        <div className="lg:col-span-2">
          <h2 id="packs-title" className="display text-[clamp(2.25rem,5vw,3.5rem)]">
            Credit packs
          </h2>
          <p className="lede mt-3">One-off payments. Buy more when you run low.</p>
        </div>

        <div>
          <table className="sheet sheet-stack">
            <thead>
              <tr>
                <th scope="col">Pack</th>
                <th scope="col" className="text-right">
                  Credits
                </th>
                <th scope="col" className="text-right">
                  Price
                </th>
                <th scope="col" className="text-right">
                  Per 100 credits
                </th>
              </tr>
            </thead>
            <tbody>
              {billing.packs.map((p) => (
                <tr key={p.id}>
                  <td className="font-semibold">{p.name}</td>
                  <td data-label="Credits" className="num sm:text-right">
                    {p.credits.toLocaleString("en-US")}
                  </td>
                  <td data-label="Price" className="num sm:text-right">
                    {money(p.price)}
                  </td>
                  <td data-label="Per 100 credits" className="num sm:text-right">
                    {money((p.price / p.credits) * 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/pricing" className="btn mt-6">
            Buy credits
          </Link>
        </div>

        <table className="sheet">
          <thead>
            <tr>
              <th scope="col">What a credit buys</th>
              <th scope="col" className="text-right">
                Cost
              </th>
            </tr>
          </thead>
          <tbody>
            {examples.map((e) => (
              <tr key={e.what}>
                <td>{e.what}</td>
                <td className="num text-right whitespace-nowrap">
                  {e.credits} {e.credits === 1 ? "credit" : "credits"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="wrap mt-20 md:mt-28" aria-labelledby="faq-title">
        <h2 id="faq-title" className="display text-[clamp(2.25rem,5vw,3.5rem)]">
          Questions
        </h2>
        <div className="mt-8 max-w-3xl border-t border-ink">
          {faq.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="text-xl leading-none text-soft group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="pb-5 pr-10 text-[0.9375rem] text-soft max-w-2xl">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="hint mt-6">
          Something else? Write to{" "}
          <a className="link" href={`mailto:${brand.supportEmail}`}>
            {brand.supportEmail}
          </a>
          .
        </p>
      </section>
    </>
  );
}
