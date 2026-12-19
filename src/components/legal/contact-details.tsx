"use client";

import { useApiQuery } from "@/hooks/use-api";
import type { SupportContact } from "@/lib/types";

/** Business details the admin saved in Settings. The in-app contact always works, so it is always shown. */
export function ContactDetails() {
  const { data } = useApiQuery<SupportContact>("/support/contact");
  const c = data?.data;
  const rows: [string, React.ReactNode][] = [];
  if (c?.businessName) rows.push(["Business", c.businessName]);
  if (c?.address) rows.push(["Address", c.address]);
  if (c?.email) {
    rows.push([
      "Email",
      <a key="email" href={`mailto:${c.email}`} className="font-medium text-primary underline underline-offset-4">
        {c.email}
      </a>,
    ]);
  }
  if (c?.hours) rows.push(["Hours", c.hours]);
  if (c?.grievanceOfficer) rows.push(["Grievance officer", c.grievanceOfficer]);
  rows.push(["In the app", "Profile → Help & support → Contact us"]);
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[10rem_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="mb-2 whitespace-pre-line sm:mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
