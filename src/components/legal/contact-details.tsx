"use client";

import { useApiQuery } from "@/hooks/use-api";
import type { SupportContact } from "@/lib/types";

/** Business details the admin saved in Settings. The in-app contact always works, so it is always shown. */
export function ContactDetails() {
  const { data } = useApiQuery<SupportContact>("/support/contact", undefined, {
    refetchInterval: false,
  });
  const c = data?.data;
  const rows: [string, React.ReactNode][] = [];
  if (c?.businessName) rows.push(["Business", c.businessName]);
  if (c?.address) rows.push(["Address", c.address]);
  if (c?.email) {
    rows.push([
      "Email",
      <a
        key="email"
        href={`mailto:${c.email}`}
        className="font-medium text-primary underline underline-offset-4"
      >
        {c.email}
      </a>,
    ]);
  }
  if (c?.hours) rows.push(["Hours", c.hours]);
  if (c?.grievanceOfficer) rows.push(["Grievance officer", c.grievanceOfficer]);
  rows.push(["In the app", "Profile → Help & support → Contact us"]);
  return (
    <dl className="divide-y rounded-xl border bg-card px-5">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="py-3 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-6"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-pre-line break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
