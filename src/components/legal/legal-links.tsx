import Link from "next/link";

export const LEGAL_PAGES = [
  { href: "/terms", label: "Terms & Conditions", short: "Terms" },
  { href: "/privacy", label: "Privacy Policy", short: "Privacy" },
  { href: "/delete-account", label: "Delete account", short: "Delete account" },
] as const;

export function LegalLinks() {
  return (
    <nav
      aria-label="Legal"
      className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm"
    >
      {LEGAL_PAGES.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
