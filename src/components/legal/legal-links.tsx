import Link from "next/link";

const LINKS = [
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/delete-account", label: "Delete account" },
];

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
