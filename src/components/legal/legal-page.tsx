import * as React from "react";
import { LegalLinks } from "./legal-links";

/** App name exactly as on the Google Play listing. */
export const STORE_APP_NAME = "InfluRewards";

export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
      <header className="border-b pb-6">
        <p className="text-sm font-semibold text-primary">{STORE_APP_NAME}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {updated}</p>
        <div className="mt-4 leading-7">{intro}</div>
      </header>
      <main className="grid gap-8 py-8">{children}</main>
      <footer className="border-t pt-6">
        <LegalLinks />
      </footer>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 leading-7">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
