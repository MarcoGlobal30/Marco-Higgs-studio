import Link from "next/link";
import { brand } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap py-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="wordmark text-xl">{brand.name}</p>
          <p className="hint mt-2">
            {brand.company}. Questions:{" "}
            <a className="link" href={`mailto:${brand.supportEmail}`}>
              {brand.supportEmail}
            </a>
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 text-[0.9375rem]" aria-label="Footer">
          <Link href="/pricing" className="inline-flex min-h-11 items-center hover:underline">
            Pricing
          </Link>
          <Link href="/legal/terms" className="inline-flex min-h-11 items-center hover:underline">
            Terms
          </Link>
          <Link href="/legal/privacy" className="inline-flex min-h-11 items-center hover:underline">
            Privacy
          </Link>
          <Link href="/legal/acceptable-use" className="inline-flex min-h-11 items-center hover:underline">
            Acceptable use
          </Link>
        </nav>
      </div>
    </footer>
  );
}
