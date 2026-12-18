"use client";

import * as React from "react";
import { RequirePermission } from "@/components/layout/guards";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, RupeeInput, Textarea } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { ALL_PLATFORMS, PLATFORM_LABELS, type CampaignPlatform } from "@/lib/campaign-platform";
import { PlatformLabel } from "@/components/campaign/platform-label";
import { Switch } from "@/components/ui/misc";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/format";
import type { PaymentReceiver, SystemConfigEntry } from "@/lib/types";

const PLATFORMS = ALL_PLATFORMS;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;
const invalidate = ["/admin/config", "/campaigns/fees"];
const DEFAULT_ENABLED: Record<CampaignPlatform, boolean> = { INSTAGRAM: true, YOUTUBE: true, FACEBOOK: true, GOOGLE_REVIEW: true, X: false };

/** One row per app: on/off switch and price per link. */
function PricesCard({ fees, enabled }: { fees: Partial<Record<CampaignPlatform, number>>; enabled: Partial<Record<CampaignPlatform, boolean>> }) {
  const [values, setValues] = React.useState(() => Object.fromEntries(PLATFORMS.map((p) => [p, paiseToRupeesInput(fees[p] ?? 10_000)])) as Record<CampaignPlatform, string>);
  const [on, setOn] = React.useState<Record<CampaignPlatform, boolean>>(() => ({ ...DEFAULT_ENABLED, ...enabled }));
  const [errors, setErrors] = React.useState<Partial<Record<CampaignPlatform, string>>>({});
  const save = useApiAction(
    async (v: { fees: Record<CampaignPlatform, number>; enabled: Record<CampaignPlatform, boolean> }) => {
      await api.put("/admin/config/campaign.feesPaise", { value: v.fees });
      await api.put("/admin/config/campaign.platformsEnabled", { value: v.enabled });
    },
    { success: "Saved", invalidate },
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out = {} as Record<CampaignPlatform, number>;
    const errs: Partial<Record<CampaignPlatform, string>> = {};
    for (const p of PLATFORMS) {
      const paise = rupeesToPaise(values[p]);
      if (paise === null || paise < 0 || paise > 10_000_000) errs[p] = "Enter ₹0 to ₹1,00,000";
      else out[p] = paise;
    }
    setErrors(errs);
    if (Object.keys(errs).length === 0) save.mutate({ fees: out, enabled: on });
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Apps and price per link</CardTitle>
          <CardDescription>
            Turn an app on or off for new campaigns. Off: influencers cannot post new links for it (running campaigns keep going). The price is taken
            from the influencer&apos;s wallet. ₹0 = free.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {PLATFORMS.map((p) => (
            <div key={p} className="grid grid-cols-[1fr_auto] items-start gap-3 rounded-lg border p-3 sm:grid-cols-[10rem_6rem_1fr] sm:items-center">
              <span className="flex items-center gap-2 text-sm font-medium">
                <PlatformLabel platform={p} />
              </span>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={on[p]} onCheckedChange={(c) => setOn((v) => ({ ...v, [p]: c }))} aria-label={`${PLATFORM_LABELS[p].label} on or off`} />
                <span className={on[p] ? "font-medium text-success" : "text-muted-foreground"}>{on[p] ? "On" : "Off"}</span>
              </label>
              <div className="col-span-2 sm:col-span-1">
                <Field label="Price per link" htmlFor={`fee-${p}`} error={errors[p]}>
                  <RupeeInput id={`fee-${p}`} value={values[p]} onChange={(e) => setValues((v) => ({ ...v, [p]: e.target.value }))} aria-invalid={!!errors[p]} />
                </Field>
              </div>
            </div>
          ))}
          <div>
            <Button type="submit" loading={save.isPending}>
              Save apps and prices
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}

type RewardKey = "INSTAGRAM" | "YOUTUBE" | "FACEBOOK" | "X" | "GOOGLE_VISIT";
const REWARD_PLATFORMS: RewardKey[] = ["INSTAGRAM", "YOUTUBE", "FACEBOOK", "X", "GOOGLE_VISIT"];
const REWARD_LABELS: Record<RewardKey, string> = {
  INSTAGRAM: "Instagram",
  YOUTUBE: "YouTube",
  FACEBOOK: "Facebook",
  X: "X (Twitter)",
  GOOGLE_VISIT: "Google visit photo",
};

function RewardsCard({ rewards }: { rewards: Partial<Record<RewardKey, number>> }) {
  const [values, setValues] = React.useState(
    () => Object.fromEntries(REWARD_PLATFORMS.map((p) => [p, paiseToRupeesInput(rewards[p] ?? 1000)])) as Record<RewardKey, string>,
  );
  const [errors, setErrors] = React.useState<Partial<Record<RewardKey, string>>>({});
  const save = useApiAction((value: Record<string, number>) => api.put("/admin/config/campaign.rewardsPaise", { value }), { success: "Rewards saved", invalidate });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out: Record<string, number> = {};
    const errs: Partial<Record<RewardKey, string>> = {};
    for (const p of REWARD_PLATFORMS) {
      const paise = rupeesToPaise(values[p]);
      const min = p === "GOOGLE_VISIT" ? 0 : 100;
      if (paise === null || paise < min || paise > 100_000) errs[p] = min === 0 ? "Enter ₹0 to ₹1,000" : "Enter ₹1 to ₹1,000";
      else out[p] = paise;
    }
    setErrors(errs);
    if (Object.keys(errs).length === 0) save.mutate(out);
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Reward per user</CardTitle>
          <CardDescription>Paid to each user when you approve their proof. Used for new campaigns. Google reviews are never paid; the Google visit photo is a separate paid task (₹0 = off).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {REWARD_PLATFORMS.map((p) => (
            <Field key={p} label={REWARD_LABELS[p]} htmlFor={`reward-${p}`} error={errors[p]}>
              <RupeeInput id={`reward-${p}`} value={values[p]} onChange={(e) => setValues((v) => ({ ...v, [p]: e.target.value }))} aria-invalid={!!errors[p]} />
            </Field>
          ))}
          <div className="sm:col-span-2 lg:col-span-5">
            <Button type="submit" loading={save.isPending}>
              Save rewards
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}

function ReceiverCard({ receiver }: { receiver: PaymentReceiver }) {
  const [form, setForm] = React.useState(receiver);
  const [error, setError] = React.useState<string>();
  const save = useApiAction((value: PaymentReceiver) => api.put("/admin/config/payment.receiver", { value }), { success: "Payment details saved", invalidate });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = { upiId: form.upiId.trim(), payeeName: form.payeeName.trim(), bankDetails: form.bankDetails.trim() };
    if (value.upiId && !UPI_REGEX.test(value.upiId)) return setError("Enter a valid UPI ID, e.g. shop@okaxis");
    if (!value.upiId && !value.bankDetails) return setError("Enter a UPI ID or bank details");
    setError(undefined);
    save.mutate(value);
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Your payment details</CardTitle>
          <CardDescription>Influencers send money here to fill their wallet. Then you check it in &quot;Add money requests&quot;.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label="UPI ID" htmlFor="upi" error={error}>
            <Input id="upi" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} placeholder="shop@okaxis" autoComplete="off" />
          </Field>
          <Field label="Name shown in UPI app" htmlFor="payee">
            <Input id="payee" value={form.payeeName} maxLength={100} onChange={(e) => setForm({ ...form, payeeName: e.target.value })} placeholder="Your business name" />
          </Field>
          <Field label="Bank details (optional)" htmlFor="bank" hint="Account name, number and IFSC, for people who pay by bank transfer.">
            <Textarea id="bank" rows={3} maxLength={500} value={form.bankDetails} onChange={(e) => setForm({ ...form, bankDetails: e.target.value })} />
          </Field>
          <div>
            <Button type="submit" loading={save.isPending}>
              Save payment details
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}

function PricesContent() {
  const { data, isLoading, error, refetch } = useApiQuery<SystemConfigEntry[]>("/admin/config");
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  const get = (key: string) => data.data.find((c) => c.key === key)?.value;
  const fees = (get("campaign.feesPaise") ?? {}) as Partial<Record<CampaignPlatform, number>>;
  const enabled = (get("campaign.platformsEnabled") ?? {}) as Partial<Record<CampaignPlatform, boolean>>;
  const receiver = { upiId: "", payeeName: "", bankDetails: "", ...((get("payment.receiver") ?? {}) as Partial<PaymentReceiver>) };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <PricesCard fees={fees} enabled={enabled} />
      <ReceiverCard receiver={receiver} />
      <div className="lg:col-span-2">
        <RewardsCard rewards={(get("campaign.rewardsPaise") ?? {}) as Partial<Record<RewardKey, number>>} />
      </div>
    </div>
  );
}

export default function PricesPage() {
  return (
    <RequirePermission permission="CONFIG_MANAGE">
      <PageHeader title="Prices & payment" description="Turn apps on or off, set the price per link and the reward per user, and where influencers pay to add money." />
      <PricesContent />
    </RequirePermission>
  );
}
