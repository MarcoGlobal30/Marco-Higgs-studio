import type { Metadata } from "next";
import { BuyButton, PaymentsNotice } from "@/components/BuyButton";
import { PacksTable } from "@/components/PacksTable";
import { normalize, tools } from "@/lib/catalog";
import { billing } from "@/lib/config";

export const metadata: Metadata = { title: "Pricing" };

// One row per model at its default settings, so people can see what a credit buys.
const rows = tools.flatMap((t) =>
  t.models.map((m) => {
    const p = normalize(t, m, {});
    const settings = [
      p.resolution,
      p.duration ? `${p.duration} s` : undefined,
      p.scale ? `${p.scale}x` : undefined,
    ]
      .filter(Boolean)
      .join(", ");
    return { key: `${t.id}-${m.id}`, tool: t.name, model: m.name, settings, credits: m.credits(p) };
  }),
);

export default function PricingPage() {
  return (
    <div className="wrap py-6 sm:py-10">
      <h1 className="display text-[clamp(3rem,11vw,6rem)] mb-4">Pricing</h1>
      <p className="lede mb-10">
        Pay for what you make. Buy a pack of credits, spend them on any tool, and get them back if a generation
        fails. No subscription, and credits don&apos;t expire. New accounts get {billing.signupBonus} free credits.
      </p>

      <section aria-labelledby="packs-h" className="max-w-3xl">
        <h2 id="packs-h" className="display text-4xl mb-4">
          Credit packs
        </h2>
        <PaymentsNotice />
        <PacksTable action={(p) => <BuyButton pack={p} />} />
        <p className="hint mt-3">Prices in {billing.currency.toUpperCase()}. Checkout is handled by Stripe.</p>
      </section>

      <section aria-labelledby="buys-h" className="mt-16 max-w-3xl">
        <h2 id="buys-h" className="display text-4xl mb-2">
          What a credit buys
        </h2>
        <p className="hint mb-4">At default settings. Higher resolution, longer clips and more images cost more; the studio shows the exact price before you generate.</p>
        <table className="sheet sheet-stack">
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">Model</th>
              <th scope="col">Settings</th>
              <th scope="col">Credits</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="font-semibold">{r.tool}</td>
                <td data-label="Model">{r.model}</td>
                <td data-label="Settings">{r.settings || "Standard"}</td>
                <td className="num" data-label="Credits">
                  {r.credits}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
