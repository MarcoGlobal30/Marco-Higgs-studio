import Link from "next/link";
import { PacksTable } from "@/components/PacksTable";
import { PromptBox } from "@/components/PromptBox";
import { priceFrom, tools } from "@/lib/catalog";
import { billing, brand } from "@/lib/config";

// Sample frames come from the demo art route until there is real work to show.
// Owner: replace these with your own best work before launch.
const samples = [
  { seed: "harbour", ar: "3:4" },
  { seed: "ridge", ar: "16:9" },
  { seed: "dune", ar: "1:1" },
  { seed: "lake", ar: "3:4" },
  { seed: "valley", ar: "16:9" },
];

const faq = [
  {
    q: "What is a credit?",
    a: "Credits pay for generations. Each tool shows its price before you run it, and a failed generation gives the credits back automatically.",
  },
  {
    q: "Is there a subscription?",
    a: "No. You buy a pack when you need one, and the credits don't expire.",
  },
  {
    q: "Who owns what I make?",
    a: "You do, within the limits of the terms and the acceptable-use rules. Don't upload images you don't have the right to use.",
  },
  {
    q: "Can I start from my own photo?",
    a: "Yes. Upload a still to animate it, edit it with words, upscale it or cut out the background.",
  },
];

export default function Home() {
  return (
    <>
      <section className="wrap pt-10 pb-12 sm:pt-16">
        <h1 className="display text-[clamp(3.25rem,13vw,8.5rem)]">
          {brand.headline.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        <p className="lede mt-5 mb-8">{brand.description}</p>
        <PromptBox />
      </section>

      <section aria-label="Sample frames" className="wrap">
        <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
          {samples.map((s) => (
            <div
              key={s.seed}
              className="frame flex-none h-48 sm:h-64 snap-start"
              style={{ aspectRatio: s.ar.replace(":", " / ") }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/demo-art?seed=${s.seed}&ar=${encodeURIComponent(s.ar)}`} alt="" loading="lazy" />
            </div>
          ))}
        </div>
        <p className="hint mt-2">Sample frames.</p>
      </section>

      <section className="wrap mt-20" aria-labelledby="tools-h">
        <h2 id="tools-h" className="display text-5xl sm:text-6xl mb-6">
          Tools
        </h2>
        <table className="sheet sheet-stack">
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">You give</th>
              <th scope="col">You get</th>
              <th scope="col">Price</th>
            </tr>
          </thead>
          <tbody>
            {tools.map((t) => (
              <tr key={t.id}>
                <td>
                  <Link href={`/studio?tool=${t.id}`} className="font-semibold hover:underline">
                    {t.name}
                  </Link>
                </td>
                <td data-label="You give">{t.gives}</td>
                <td data-label="You get">{t.gets}</td>
                <td className="num whitespace-nowrap" data-label="Price">
                  from {priceFrom(t)} credits
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="wrap mt-20" aria-labelledby="packs-h">
        <h2 id="packs-h" className="display text-5xl sm:text-6xl mb-2">
          Credits
        </h2>
        <p className="lede mb-6">
          Buy once, use whenever. New accounts get {billing.signupBonus} free credits.
        </p>
        <PacksTable />
        <Link href="/pricing" className="btn mt-6">
          See pricing
        </Link>
      </section>

      <section className="wrap mt-20" aria-labelledby="faq-h">
        <h2 id="faq-h" className="display text-5xl sm:text-6xl mb-6">
          Questions
        </h2>
        <dl className="max-w-2xl divide-y divide-line border-y border-line">
          {faq.map((f) => (
            <div key={f.q} className="py-5">
              <dt className="font-semibold">{f.q}</dt>
              <dd className="text-soft mt-1">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
