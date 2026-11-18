import Link from "next/link";

const pages = [
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/legal/acceptable-use", label: "Acceptable use" },
];

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap py-6 sm:py-10">
      <p className="notice mb-8 max-w-2xl" role="note">
        <strong>Draft, not legal advice.</strong> These pages are a starting point written for a lawyer to review
        and complete before the site takes payments from the public. Text in [square brackets] still needs a
        decision.
      </p>
      <nav aria-label="Legal pages" className="flex flex-wrap gap-2 mb-8">
        {pages.map((p) => (
          <Link key={p.href} href={p.href} className="chip inline-flex items-center">
            {p.label}
          </Link>
        ))}
      </nav>
      <article className="prose-legal">{children}</article>
    </div>
  );
}
