import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { LEGAL_PAGES, LegalLinks } from "./legal-links";
import { LegalToc, type TocItem } from "./legal-toc";

/** App name exactly as on the Google Play listing. */
export const STORE_APP_NAME = "InfluRewards";

/** "5. Campaigns (influencers)" → number 5, text, and an id for links. */
function parseTitle(title: string): TocItem {
  const m = /^(\d+)\.\s+(.*)$/.exec(title);
  const text = m ? m[2]! : title;
  return { number: m?.[1], text, id: text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") };
}

export function LegalPage({
  path,
  title,
  updated,
  intro,
  summary,
  children,
}: {
  path: (typeof LEGAL_PAGES)[number]["href"];
  title: string;
  updated: string;
  intro: React.ReactNode;
  /** The main points in a few words, shown before the full text. */
  summary?: string[];
  children: React.ReactNode;
}) {
  const toc = React.Children.toArray(children)
    .filter((c): c is React.ReactElement<{ title: string }> => React.isValidElement(c) && c.type === Section)
    .map((c) => parseTitle(c.props.title));
  // Short pages do not need a contents list.
  const showToc = toc.length > 5;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b bg-card print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 px-5">
          <span className="pt-3 font-semibold tracking-tight sm:py-4">{STORE_APP_NAME}</span>
          <nav aria-label="Pages" className="-mx-2 flex w-full sm:w-auto">
            {LEGAL_PAGES.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.href === path ? "page" : undefined}
                className={cn(
                  "border-b-2 px-2 py-3 text-sm transition-colors sm:px-3 sm:py-4",
                  l.href === path ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {l.short}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="border-b bg-card">
        <div className={cn("mx-auto px-5 py-10 sm:py-14", showToc ? "max-w-5xl" : "max-w-3xl")}>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: {updated}</p>
          <div className="mt-5 max-w-[65ch] leading-7">{intro}</div>
          {summary && (
            <section aria-labelledby="in-short" className="mt-8">
              <h2 id="in-short" className="font-semibold">
                In short
              </h2>
              <ul className="mt-3 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                {summary.map((s) => (
                  <li key={s} className="flex gap-3 leading-6">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">This is only a summary. The full text below is what applies.</p>
            </section>
          )}
        </div>
      </div>

      <div className={cn("mx-auto px-5 py-8 sm:py-12", showToc ? "grid max-w-5xl gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14" : "max-w-3xl")}>
        {showToc && <LegalToc items={toc} />}
        <main className="grid min-w-0 gap-10">{children}</main>
      </div>

      <footer className="border-t px-5 py-8 print:hidden">
        <LegalLinks />
      </footer>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { id, number, text } = parseTitle(title);
  return (
    <section id={id} className="grid max-w-[68ch] scroll-mt-28 gap-3 leading-7 sm:scroll-mt-20">
      <h2 className="text-xl font-semibold tracking-tight">
        {number && <span className="mr-2.5 text-primary tabular-nums">{number}</span>}
        {text}
      </h2>
      {children}
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-2.5 pl-5 marker:text-muted-foreground">
      {items.map((item, i) => (
        <li key={i} className="pl-1">
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The refund rule as a picture: ₹30 for 50 likes, ₹10 fee, 30 likes came. */
export function RefundExample() {
  const parts = [
    { rupees: 10, label: "Platform fee, kept", className: "bg-primary text-primary-foreground" },
    { rupees: 12, label: "Paid to the 30 users who liked", className: "bg-secondary text-secondary-foreground" },
    { rupees: 8, label: "Back to your wallet for the 20 missing likes", className: "bg-success/20 text-foreground" },
  ];
  return (
    <figure className="rounded-xl border bg-card p-4 sm:p-5">
      <figcaption className="font-medium">Example: you pay ₹30 for 50 likes, and 30 likes come</figcaption>
      <div aria-hidden className="mt-4 flex h-11 gap-0.5 overflow-hidden rounded-lg text-sm font-semibold tabular-nums">
        {parts.map((p) => (
          <div key={p.label} style={{ flexGrow: p.rupees, flexBasis: 0 }} className={cn("grid place-items-center", p.className)}>
            ₹{p.rupees}
          </div>
        ))}
      </div>
      <dl className="mt-4 grid gap-2 text-sm">
        {parts.map((p) => (
          <div key={p.label} className="flex items-baseline gap-3">
            <dt className="flex flex-1 items-baseline gap-2.5">
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full ring-1 ring-border", p.className)} />
              {p.label}
            </dt>
            <dd className="font-semibold tabular-nums">₹{p.rupees}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
