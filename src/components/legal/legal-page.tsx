import * as React from "react";
import Link from "next/link";
import { type LucideIcon } from "lucide-react";
import { SiteBottomBar, SiteTopBar } from "@/components/site/site-chrome";
import { cn } from "@/lib/utils";
import { LEGAL_PAGES } from "./legal-links";
import { LegalToc, type TocItem } from "./legal-toc";

/** App name exactly as on the Google Play listing. */
export const STORE_APP_NAME = "InfluRewards";

/** "5. Campaigns (influencers)" → number 5, text, and an id for links. */
function parseTitle(title: string): TocItem {
  const m = /^(\d+)\.\s+(.*)$/.exec(title);
  const text = m ? m[2]! : title;
  return {
    number: m?.[1],
    text,
    id: text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
  };
}

/** One brand colour per point. Dark text on the light colours keeps them readable. */
const TONES = [
  {
    tile: "bg-brand-violet/10 dark:bg-brand-violet/30",
    icon: "bg-brand-violet text-white",
  },
  {
    tile: "bg-brand-green/12 dark:bg-brand-green/20",
    icon: "bg-brand-green text-brand-ink",
  },
  {
    tile: "bg-brand-saffron/18 dark:bg-brand-saffron/20",
    icon: "bg-brand-saffron text-brand-ink",
  },
  {
    tile: "bg-brand-coral/12 dark:bg-brand-coral/20",
    icon: "bg-brand-coral text-brand-ink",
  },
];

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
  summary?: { icon: LucideIcon; text: string }[];
  children: React.ReactNode;
}) {
  const toc = React.Children.toArray(children)
    .filter(
      (c): c is React.ReactElement<{ title: string }> =>
        React.isValidElement(c) && c.type === Section,
    )
    .map((c) => parseTitle(c.props.title));
  // Short pages do not need a contents list.
  const showToc = toc.length > 5;

  return (
    <div className="min-h-dvh">
      <SiteTopBar />

      <div className="bg-brand-deep text-white">
        <nav
          aria-label="Legal pages"
          className="border-b border-white/10 print:hidden"
        >
          <div
            className={cn(
              "mx-auto flex gap-1 overflow-x-auto px-3",
              showToc ? "max-w-5xl" : "max-w-3xl",
            )}
          >
            {LEGAL_PAGES.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.href === path ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap border-b-2 px-2 py-3 text-sm transition-colors sm:px-3",
                  l.href === path
                    ? "border-brand-saffron font-medium text-white"
                    : "border-transparent text-white/75 hover:text-white",
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
        <div
          className={cn(
            "mx-auto px-5 py-10 sm:py-14",
            showToc ? "max-w-5xl" : "max-w-3xl",
          )}
        >
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-white/75">Last updated: {updated}</p>
          <div className="mt-5 max-w-[65ch] leading-7">{intro}</div>
        </div>
      </div>

      {summary && (
        <section
          aria-labelledby="in-short"
          className="mx-auto max-w-5xl px-5 pt-8 sm:pt-10"
        >
          <h2 id="in-short" className="text-xl font-semibold tracking-tight">
            In short
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {summary.map(({ icon: Icon, text }, i) => {
              const tone = TONES[i % TONES.length]!;
              return (
                <li
                  key={text}
                  className={cn(
                    "flex gap-3 rounded-xl p-4 leading-6 lg:flex-col",
                    tone.tile,
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      tone.icon,
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                  </span>
                  {text}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            This is only a summary. The full text below is what applies.
          </p>
        </section>
      )}

      <div
        className={cn(
          "mx-auto px-5 py-8 sm:py-12",
          showToc
            ? "grid max-w-5xl gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14"
            : "max-w-3xl",
        )}
      >
        {showToc && <LegalToc items={toc} />}
        <main className="grid min-w-0 gap-10">{children}</main>
      </div>

      <SiteBottomBar />
    </div>
  );
}

/** Titles ending in "(users)" or "(influencers)" get a coloured tag, so people find their own part. */
const AUDIENCE: Record<string, string> = {
  users: "bg-brand-green text-brand-ink",
  influencers: "bg-brand-saffron text-brand-ink",
};

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { id, number, text } = parseTitle(title);
  const m = /^(.*) \((users|influencers)\)$/.exec(text);
  return (
    <section id={id} className="grid max-w-[68ch] scroll-mt-24 gap-3 leading-7">
      <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-semibold tracking-tight">
        {number && (
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-violet text-sm text-white tabular-nums">
            {number}
          </span>
        )}
        <span>{m ? m[1] : text}</span>
        {m && (
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-medium tracking-normal capitalize",
              AUDIENCE[m[2]!],
            )}
          >
            {m[2]}
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-2.5 pl-5 marker:text-brand-violet dark:marker:text-primary">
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
    {
      rupees: 10,
      label: "Platform fee, kept",
      className: "bg-brand-violet text-white",
    },
    {
      rupees: 12,
      label: "Paid to the 30 users who liked",
      className: "bg-brand-saffron text-brand-ink",
    },
    {
      rupees: 8,
      label: "Back to your wallet for the 20 missing likes",
      className: "bg-brand-green text-brand-ink",
    },
  ];
  return (
    <figure className="rounded-xl border bg-card p-4 sm:p-5">
      <figcaption className="font-medium">
        Example: you pay ₹30 for 50 likes, and 30 likes come
      </figcaption>
      <div
        aria-hidden
        className="mt-4 flex h-11 gap-0.5 overflow-hidden rounded-lg text-sm font-semibold tabular-nums"
      >
        {parts.map((p) => (
          <div
            key={p.label}
            style={{ flexGrow: p.rupees, flexBasis: 0 }}
            className={cn("grid place-items-center", p.className)}
          >
            ₹{p.rupees}
          </div>
        ))}
      </div>
      <dl className="mt-4 grid gap-2 text-sm">
        {parts.map((p) => (
          <div key={p.label} className="flex items-baseline gap-3">
            <dt className="flex flex-1 items-baseline gap-2.5">
              <span
                aria-hidden
                className={cn("size-2.5 shrink-0 rounded-full", p.className)}
              />
              {p.label}
            </dt>
            <dd className="font-semibold tabular-nums">₹{p.rupees}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
