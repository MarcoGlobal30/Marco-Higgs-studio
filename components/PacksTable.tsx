import { billing, type Pack } from "@/lib/config";
import { formatCredits } from "@/lib/client";

const perCredit = (p: Pack) => (p.price / p.credits) * 100;

/** Credit packs as a call-sheet table. `action` renders the last column. */
export function PacksTable({ action }: { action?: (pack: Pack) => React.ReactNode }) {
  const sym = billing.currencySymbol;
  return (
    <table className="sheet sheet-stack">
      <thead>
        <tr>
          <th scope="col">Pack</th>
          <th scope="col">Credits</th>
          <th scope="col">Price</th>
          <th scope="col">Per credit</th>
          {action ? <th scope="col"><span className="sr-only">Buy</span></th> : null}
        </tr>
      </thead>
      <tbody>
        {billing.packs.map((p) => (
          <tr key={p.id}>
            <td className="font-semibold">{p.name}</td>
            <td className="num" data-label="Credits">{formatCredits(p.credits)}</td>
            <td className="num" data-label="Price">
              {sym}
              {p.price}
            </td>
            <td className="num" data-label="Per credit">
              {perCredit(p).toFixed(1)}¢
            </td>
            {action ? <td className="pt-3 sm:pt-[0.875rem] sm:text-right">{action(p)}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
