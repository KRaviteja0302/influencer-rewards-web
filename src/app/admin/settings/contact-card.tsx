"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import type { SupportContact } from "@/lib/types";

/** Business details shown in the app and on the Terms, Privacy and Delete account pages. */
export function ContactCard() {
  const { data } = useApiQuery<SupportContact>("/support/contact", undefined, { refetchInterval: false });
  if (!data?.data) return null;
  return <ContactForm initial={data.data} />;
}

function ContactForm({ initial }: { initial: SupportContact }) {
  const [v, setV] = React.useState(initial);
  const [errors, setErrors] = React.useState<{ businessName?: string; email?: string }>({});
  const save = useApiAction((value: SupportContact) => api.put("/admin/config/support.contact", { value }), {
    success: "Business details saved",
    invalidate: ["/admin/config", "/support/contact"],
  });
  const set = (k: keyof SupportContact) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((o) => ({ ...o, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      businessName: v.businessName.trim() ? undefined : "Enter your business name",
      email: /^\S+@\S+\.\S+$/.test(v.email.trim()) ? undefined : "Enter a valid email",
    };
    setErrors(next);
    if (!next.businessName && !next.email) save.mutate(v);
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Business details</CardTitle>
          <CardDescription>Everyone can see these in the app and on the Terms, Privacy Policy and Delete account pages.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name" htmlFor="bc-name" error={errors.businessName}>
            <Input id="bc-name" value={v.businessName} maxLength={120} onChange={set("businessName")} aria-invalid={!!errors.businessName} />
          </Field>
          <Field label="Support email" htmlFor="bc-email" error={errors.email}>
            <Input id="bc-email" type="email" value={v.email} onChange={set("email")} aria-invalid={!!errors.email} />
          </Field>
          <Field label="Support hours" htmlFor="bc-hours">
            <Input id="bc-hours" value={v.hours} maxLength={120} onChange={set("hours")} />
          </Field>
          <Field label="Grievance officer" htmlFor="bc-officer" hint="Name of the person who handles complaints">
            <Input id="bc-officer" value={v.grievanceOfficer} maxLength={120} onChange={set("grievanceOfficer")} />
          </Field>
          <Field label="Address" htmlFor="bc-address" className="sm:col-span-2">
            <Textarea id="bc-address" rows={2} value={v.address} maxLength={300} onChange={set("address")} />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" loading={save.isPending}>
              Save business details
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}
