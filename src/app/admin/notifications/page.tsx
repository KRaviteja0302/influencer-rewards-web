"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { ConfirmDialog } from "@/components/shared/dialogs";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useApiAction } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const schema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(150, "Max 150 characters"),
  body: z.string().trim().min(5, "Message is too short").max(1000, "Max 1000 characters"),
  audience: z.enum(["ALL", "USER", "INFLUENCER"]),
  userIds: z
    .string()
    .refine(
      (v) =>
        v
          .split(/[\s,]+/)
          .filter(Boolean)
          .every((id) => UUID_RE.test(id)),
      "Enter valid user IDs (UUIDs) separated by commas or new lines",
    ),
});
type Values = z.infer<typeof schema>;

function BroadcastForm() {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { title: "", body: "", audience: "ALL", userIds: "" } });
  const { errors } = form.formState;
  const [pending, setPending] = React.useState<Values | null>(null);
  const send = useApiAction(
    (v: Values) => {
      const ids = v.userIds.split(/[\s,]+/).filter(Boolean);
      return api.post<{ sent: number }>("/admin/notifications/broadcast", {
        title: v.title,
        body: v.body,
        audience: v.audience,
        userIds: ids.length ? ids : undefined,
      });
    },
    {
      success: (r) => `Notification sent to ${formatNumber(r.data?.sent)} recipient(s)`,
      onSuccess: () => form.reset(),
    },
  );
  const [title, body, audience, userIds] = useWatch({ control: form.control, name: ["title", "body", "audience", "userIds"] });
  const userIdCount = (userIds ?? "").split(/[\s,]+/).filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader>
          <CardTitle>Compose</CardTitle>
          <CardDescription>Delivered as an in-app notification and push (when the user has enabled it).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit((v) => setPending(v))} className="grid gap-4" noValidate>
            <Field label="Audience" htmlFor="bc-audience">
              <NativeSelect id="bc-audience" {...form.register("audience")}>
                <option value="ALL">Everyone</option>
                <option value="USER">Users only</option>
                <option value="INFLUENCER">Influencers only</option>
              </NativeSelect>
            </Field>
            <Field label="Title" htmlFor="bc-title" error={errors.title?.message}>
              <Input id="bc-title" maxLength={150} aria-invalid={!!errors.title} {...form.register("title")} />
            </Field>
            <Field label="Message" htmlFor="bc-body" error={errors.body?.message} hint={`${body.length}/1000`}>
              <Textarea id="bc-body" rows={5} maxLength={1000} aria-invalid={!!errors.body} {...form.register("body")} />
            </Field>
            <Field
              label="Specific user IDs (optional)"
              htmlFor="bc-ids"
              error={errors.userIds?.message}
              hint="Leave empty to send to the whole audience. Paste UUIDs separated by commas or new lines to target individuals."
            >
              <Textarea id="bc-ids" rows={3} className="font-mono text-xs" aria-invalid={!!errors.userIds} {...form.register("userIds")} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit">
                <Send /> Review &amp; send
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border bg-muted/40 p-4">
            <p className="text-sm font-semibold">{title || "Notification title"}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{body || "Your message will appear here."}</p>
          </div>
        </CardContent>
      </Card>
      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title="Send this notification?"
        description={
          userIdCount
            ? `It will be sent to ${userIdCount} specific user(s). This cannot be undone.`
            : `It will be sent to ${audience === "ALL" ? "everyone" : audience === "USER" ? "all users" : "all influencers"}. This cannot be undone.`
        }
        confirmLabel="Send now"
        onConfirm={async () => {
          if (pending) await send.mutateAsync(pending);
        }}
      />
    </div>
  );
}

export default function BroadcastPage() {
  return (
    <RequirePermission permission="NOTIFICATIONS_MANAGE">
      <PageHeader title="Broadcast notification" description="Send announcements to users and influencers." />
      <BroadcastForm />
    </RequirePermission>
  );
}
