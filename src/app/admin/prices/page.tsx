"use client";

import * as React from "react";
import { RequirePermission } from "@/components/layout/guards";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, NativeSelect, RupeeInput, Textarea } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { ALL_PLATFORMS, PLATFORM_LABELS, platformFeeOn, type BuiltinPlatform } from "@/lib/campaign-platform";
import { ConfirmDialog } from "@/components/shared/dialogs";
import { Plus, Trash2 } from "lucide-react";
import { PlatformLabel } from "@/components/campaign/platform-label";
import { Switch } from "@/components/ui/misc";
import { formatINR, paiseToRupeesInput, rupeesToPaise } from "@/lib/format";
import type { PaymentReceiver, PlatformFee, SystemConfigEntry } from "@/lib/types";

const PLATFORMS = ALL_PLATFORMS;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;
const invalidate = ["/admin/config", "/campaigns/fees"];
const DEFAULT_ENABLED: Record<BuiltinPlatform, boolean> = { INSTAGRAM: true, YOUTUBE: true, FACEBOOK: true, GOOGLE_REVIEW: true, X: false };

/** Only the built-in apps' values (the saved switches may hold other keys). */
function pickBuiltin<T>(v: Partial<Record<string, T>>): Partial<Record<BuiltinPlatform, T>> {
  return Object.fromEntries(ALL_PLATFORMS.filter((p) => v[p] !== undefined).map((p) => [p, v[p]])) as Partial<Record<BuiltinPlatform, T>>;
}

/** What the admin keeps or loses on one link when `people` users are paid. */
function KeepText({ price, people, reward, platformFee }: { price: number; people: number; reward: number; platformFee?: PlatformFee }) {
  const fee = platformFeeOn(price, platformFee);
  const usersGet = people * reward;
  const keep = price - usersGet;
  return (
    <>
      Influencer pays {formatINR(price)}
      {fee > 0 && `, with ${formatINR(fee)} platform fee inside`}. Users can get {formatINR(usersGet)} ({people} people, {formatINR(reward)} each). You{" "}
      <span className={keep < 0 ? "font-medium text-destructive" : "font-medium text-success"}>
        {keep < 0 ? "can lose" : "keep"} {formatINR(Math.abs(keep))}
      </span>
      .
    </>
  );
}

/** A link without a count pays only as many users as its price allows after the platform fee. */
function LinkText({ price, reward, platformFee, google }: { price: number; reward: number; platformFee: PlatformFee; google?: boolean }) {
  const people = Math.floor((price - platformFeeOn(price, platformFee)) / reward);
  if (people >= 1) return <KeepText price={price} people={people} reward={reward} platformFee={platformFee} />;
  return (
    <span className="font-medium text-destructive">
      {google
        ? "The price is too low for the paid visit photo, so only the unpaid review is posted."
        : `Nobody can be paid ${formatINR(reward)} from this price, so influencers cannot post this. Set a higher price or a smaller reward.`}
    </span>
  );
}

/** Reward per user for links without a count; null = nobody is paid, or a count task shares the price. */
type UncountedRule = (app: string) => number | null;

/** One row per app: on/off switch and price per link. */
function PricesCard({
  fees,
  enabled,
  uncounted,
  platformFee,
}: {
  fees: Partial<Record<string, number>>;
  enabled: Partial<Record<string, boolean>>;
  uncounted: UncountedRule;
  platformFee: PlatformFee;
}) {
  const [values, setValues] = React.useState(() => Object.fromEntries(PLATFORMS.map((p) => [p, paiseToRupeesInput(fees[p] ?? 10_000)])) as Record<BuiltinPlatform, string>);
  const [on, setOn] = React.useState<Record<BuiltinPlatform, boolean>>(() => ({ ...DEFAULT_ENABLED, ...pickBuiltin(enabled) }));
  const [errors, setErrors] = React.useState<Partial<Record<BuiltinPlatform, string>>>({});
  const save = useApiAction(
    async (v: { fees: Record<BuiltinPlatform, number>; enabled: Record<BuiltinPlatform, boolean> }) => {
      await api.put("/admin/config/campaign.feesPaise", { value: v.fees });
      await api.put("/admin/config/campaign.platformsEnabled", { value: v.enabled });
    },
    { success: "Saved", invalidate },
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out = {} as Record<BuiltinPlatform, number>;
    const errs: Partial<Record<BuiltinPlatform, string>> = {};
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
            from the influencer&apos;s wallet. Users are paid only from this price, so you never lose. &quot;Tasks with a count&quot; below uses this same price.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {PLATFORMS.map((p) => {
            const reward = uncounted(p);
            const price = rupeesToPaise(values[p]);
            return (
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
              {on[p] && reward !== null && price !== null && (
                <p className="col-span-full text-sm text-muted-foreground">
                  <LinkText price={price} reward={reward} platformFee={platformFee} google={p === "GOOGLE_REVIEW"} />
                </p>
              )}
            </div>
            );
          })}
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

type CountTaskKey = "INSTAGRAM_LIKE" | "YOUTUBE_SHORT" | "YOUTUBE_LONG";
interface CountTaskSetting {
  enabled: boolean;
  size: number;
  maxPacks: number;
  watchMinutes?: number;
}
const COUNT_TASKS: { key: CountTaskKey; title: string; hint: string; unit: string }[] = [
  { key: "INSTAGRAM_LIKE", title: "Instagram: likes", hint: "Each user likes the post and sends a screenshot.", unit: "Likes" },
  { key: "YOUTUBE_SHORT", title: "YouTube: Short video", hint: "Each user watches the Short and comments, then sends a screenshot.", unit: "People" },
  { key: "YOUTUBE_LONG", title: "YouTube: Long video", hint: "Each user likes, comments and watches the minimum minutes, then sends a screenshot.", unit: "People" },
];
const COUNT_DEFAULTS: Record<CountTaskKey, CountTaskSetting> = {
  INSTAGRAM_LIKE: { enabled: false, size: 50, maxPacks: 1 },
  YOUTUBE_SHORT: { enabled: false, size: 50, maxPacks: 1 },
  YOUTUBE_LONG: { enabled: false, size: 20, maxPacks: 1, watchMinutes: 15 },
};
/** Settings saved before (price per person, smallest/largest count), shown as people per link. */
function upgradeOld(v: Record<string, unknown> | undefined): Partial<CountTaskSetting> | undefined {
  if (!v || "size" in v || !("min" in v)) return v as Partial<CountTaskSetting> | undefined;
  const size = Number(v.min) || 1;
  return {
    enabled: Boolean(v.enabled),
    size,
    maxPacks: Math.min(50, Math.max(1, Math.floor((Number(v.max) || size) / size))),
    watchMinutes: v.watchMinutes === undefined ? undefined : Number(v.watchMinutes),
  };
}
type CountForm = Record<CountTaskKey, { enabled: boolean; size: string; packs: string; minutes: string }>;
type CountErrors = Partial<Record<CountTaskKey, Partial<Record<"size" | "packs" | "minutes", string>>>>;
/** Each task uses the app's "Price per link". Users share what is left after the platform fee. */
const TASK_APP: Record<CountTaskKey, "INSTAGRAM" | "YOUTUBE"> = { INSTAGRAM_LIKE: "INSTAGRAM", YOUTUBE_SHORT: "YOUTUBE", YOUTUBE_LONG: "YOUTUBE" };

/** Count-based tasks: one link = N likes (or people) for a price; the users share it after the platform fee. */
function CountTasksCard({
  saved,
  fees,
  platformFee,
}: {
  saved: Partial<Record<CountTaskKey, Record<string, unknown>>>;
  fees: Partial<Record<string, number>>;
  platformFee: PlatformFee;
}) {
  const [form, setForm] = React.useState<CountForm>(() => {
    const out = {} as CountForm;
    for (const { key } of COUNT_TASKS) {
      const v = { ...COUNT_DEFAULTS[key], ...upgradeOld(saved[key]) };
      out[key] = {
        enabled: v.enabled,
        size: String(v.size),
        packs: String(v.maxPacks),
        minutes: String(v.watchMinutes ?? 15),
      };
    }
    return out;
  });
  const [errors, setErrors] = React.useState<CountErrors>({});
  const save = useApiAction((value: Record<CountTaskKey, CountTaskSetting>) => api.put("/admin/config/campaign.countTasks", { value }), {
    success: "Task settings saved",
    invalidate,
  });
  const set = (k: CountTaskKey, patch: Partial<CountForm[CountTaskKey]>) => setForm((f) => ({ ...f, [k]: { ...f[k], ...patch } }));
  const whole = (v: string, lo: number, hi: number) => (/^\d+$/.test(v.trim()) && Number(v) >= lo && Number(v) <= hi ? Number(v) : null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: CountErrors = {};
    const out = {} as Record<CountTaskKey, CountTaskSetting>;
    for (const { key } of COUNT_TASKS) {
      const f = form[key];
      const er: CountErrors[CountTaskKey] = {};
      const size = whole(f.size, 1, 10_000);
      const packs = whole(f.packs, 1, 50);
      const minutes = whole(f.minutes, 1, 180);
      if (size === null) er.size = "1 to 10,000";
      if (packs === null) er.packs = "1 to 50";
      if (key === "YOUTUBE_LONG" && minutes === null) er.minutes = "1 to 180";
      if (Object.keys(er).length) errs[key] = er;
      else
        out[key] = {
          enabled: f.enabled,
          size: size!,
          maxPacks: packs!,
          ...(key === "YOUTUBE_LONG" ? { watchMinutes: minutes! } : {}),
        };
    }
    setErrors(errs);
    if (Object.keys(errs).length === 0) save.mutate(out);
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Tasks with a count</CardTitle>
          <CardDescription>
            On: one link gets a fixed number of likes (or people), and the campaign stops by itself when that many are paid. Your platform fee is taken from the price and the users share the
            rest, so you never lose. If fewer people come, the money for the missing ones goes back to the influencer.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {COUNT_TASKS.map(({ key, title, hint, unit }) => {
            const f = form[key];
            const size = Number(f.size) || 0;
            const app = TASK_APP[key];
            const price = fees[app] ?? 10_000;
            const reward = size > 0 ? Math.floor((price - platformFeeOn(price, platformFee)) / size) : 0;
            const packs = Number(f.packs) || 0;
            const lower = unit.toLowerCase();
            return (
              <div key={key} className="grid gap-3 rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{title}</p>
                    <p className="text-sm text-muted-foreground">{hint}</p>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={f.enabled} onCheckedChange={(c) => set(key, { enabled: c })} aria-label={`${title} on or off`} />
                    <span className={f.enabled ? "font-medium text-success" : "text-muted-foreground"}>{f.enabled ? "On" : "Off"}</span>
                  </label>
                </div>
                <div className={`grid items-start gap-3 sm:grid-cols-2 ${key === "YOUTUBE_LONG" ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                  <Field label={`${unit} per link`} htmlFor={`ct-size-${key}`} error={errors[key]?.size}>
                    <Input id={`ct-size-${key}`} inputMode="numeric" value={f.size} onChange={(e) => set(key, { size: e.target.value })} />
                  </Field>
                  <Field label="Price per link" htmlFor={`ct-price-${key}`} hint={`Change it above, in ${app === "INSTAGRAM" ? "Instagram" : "YouTube"}`}>
                    <RupeeInput id={`ct-price-${key}`} value={paiseToRupeesInput(price)} readOnly className="bg-muted" />
                  </Field>
                  <Field label="Most links at once" htmlFor={`ct-packs-${key}`} error={errors[key]?.packs}>
                    <Input id={`ct-packs-${key}`} inputMode="numeric" value={f.packs} onChange={(e) => set(key, { packs: e.target.value })} />
                  </Field>
                  {key === "YOUTUBE_LONG" && (
                    <Field label="Minimum watch minutes" htmlFor={`ct-min-watch`} error={errors[key]?.minutes}>
                      <Input id="ct-min-watch" inputMode="numeric" value={f.minutes} onChange={(e) => set(key, { minutes: e.target.value })} />
                    </Field>
                  )}
                </div>
                {size > 0 && reward < 1 && (
                  <p className="text-sm font-medium text-destructive">Nothing is left for the users, so influencers cannot post this. Set a higher price, fewer {lower} or a smaller platform fee.</p>
                )}
                {size > 0 && reward >= 1 && (
                  <p className="text-sm text-muted-foreground">
                    {size} {lower}: <KeepText price={price} people={size} reward={reward} platformFee={platformFee} />{" "}
                    {packs > 1 ? `Influencer can choose up to ${size * packs} ${lower} (${formatINR(price * packs)}).` : `Only ${size} ${lower} per link.`}
                  </p>
                )}
              </div>
            );
          })}
          <div>
            <Button type="submit" loading={save.isPending}>
              Save task settings
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}

/** `counted`: apps whose links all have a count. Their users share the price, so they have no reward setting. */
function RewardsCard({
  rewards,
  counted,
  shares,
}: {
  rewards: Partial<Record<RewardKey, number>>;
  counted: string[];
  /** Count tasks that are on, with the reward worked out from the price. */
  shares: { key: CountTaskKey; title: string; people: number; rewardPaise: number }[];
}) {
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
          <CardDescription>Paid to each user when you approve their proof. Grey boxes are tasks with a count: the system works out the reward from the price. Google reviews are never paid; the Google visit photo is a separate paid task (₹0 = off).</CardDescription>
        </CardHeader>
        <CardContent className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {shares.map((x) => (
            <Field key={x.key} label={x.title} htmlFor={`share-${x.key}`} hint={`By itself, for ${x.people} ${x.key === "INSTAGRAM_LIKE" ? "likes" : "people"}`}>
              <RupeeInput id={`share-${x.key}`} value={paiseToRupeesInput(x.rewardPaise)} readOnly className="bg-muted" />
            </Field>
          ))}
          {REWARD_PLATFORMS.filter((p) => !counted.includes(p)).map((p) => (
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

interface SavedApp {
  key: string;
  name: string;
  domains: string[];
  enabled: boolean;
  feePaise: number;
  rewardPaise: number;
  instructions?: string;
}
interface AppRow {
  key: string;
  name: string;
  domains: string;
  enabled: boolean;
  fee: string;
  reward: string;
  instructions: string;
}
type AppErrors = Partial<Record<"name" | "domains" | "fee" | "reward", string>>;

const toRow = (a: SavedApp): AppRow => ({
  key: a.key,
  name: a.name,
  domains: a.domains.join(", "),
  enabled: a.enabled,
  fee: paiseToRupeesInput(a.feePaise),
  reward: paiseToRupeesInput(a.rewardPaise),
  instructions: a.instructions ?? "",
});
const RESERVED = new Set(["INSTAGRAM", "YOUTUBE", "FACEBOOK", "GOOGLE_REVIEW", "GOOGLE_VISIT", "X", "OTHER"]);
const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const cleanDomain = (d: string) =>
  d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");

/** Key saved for a new app, from its name: "Snap Chat" → SNAP_CHAT. */
function keyFor(name: string, taken: Set<string>): string {
  let base = name.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);
  if (!/^[A-Z]/.test(base)) base = `APP_${base}`.slice(0, 24);
  if (base.length < 2) base = "APP";
  let key = base;
  for (let i = 2; RESERVED.has(key) || taken.has(key); i++) key = `${base}_${i}`;
  return key;
}

/** Apps the admin adds: name, website, on/off, price per link, reward per user. They show in the app by themselves. */
function AddedAppsCard({ saved, platformFee }: { saved: SavedApp[]; platformFee: PlatformFee }) {
  const [rows, setRows] = React.useState<AppRow[]>(() => saved.map(toRow));
  const [errors, setErrors] = React.useState<Record<number, AppErrors>>({});
  const [removing, setRemoving] = React.useState<number | null>(null);
  const save = useApiAction((value: SavedApp[]) => api.put("/admin/config/campaign.customPlatforms", { value }), { success: "Apps saved", invalidate });

  const update = (i: number, patch: Partial<AppRow>) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const add = () => setRows((r) => [...r, { key: "", name: "", domains: "", enabled: true, fee: "100", reward: "10", instructions: "" }]);

  const build = (list: AppRow[]): SavedApp[] | null => {
    const errs: Record<number, AppErrors> = {};
    const out: SavedApp[] = [];
    const taken = new Set(list.map((r) => r.key).filter(Boolean));
    const seenDomains = new Set<string>();
    list.forEach((r, i) => {
      const e: AppErrors = {};
      const name = r.name.trim();
      if (name.length < 2 || name.length > 40) e.name = "Enter the app name (2 to 40 letters)";
      const domains = r.domains.split(/[,\s]+/).map(cleanDomain).filter(Boolean);
      if (!domains.length) e.domains = "Enter the website, e.g. snapchat.com";
      else if (domains.length > 5) e.domains = "Up to 5 websites";
      else {
        const bad = domains.find((d) => !DOMAIN_RE.test(d));
        const dup = domains.find((d) => seenDomains.has(d));
        if (bad) e.domains = `"${bad}" is not a website like snapchat.com`;
        else if (dup) e.domains = `${dup} is used by two apps`;
        domains.forEach((d) => seenDomains.add(d));
      }
      const fee = rupeesToPaise(r.fee);
      if (fee === null || fee < 0 || fee > 10_000_000) e.fee = "Enter ₹0 to ₹1,00,000";
      const reward = rupeesToPaise(r.reward);
      if (reward === null || reward < 100 || reward > 100_000) e.reward = "Enter ₹1 to ₹1,000";
      if (Object.keys(e).length) {
        errs[i] = e;
        return;
      }
      const key = r.key || keyFor(name, taken);
      taken.add(key);
      out.push({
        key,
        name,
        domains,
        enabled: r.enabled,
        feePaise: fee!,
        rewardPaise: reward!,
        ...(r.instructions.trim() ? { instructions: r.instructions.trim().slice(0, 500) } : {}),
      });
    });
    setErrors(errs);
    return Object.keys(errs).length ? null : out;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = build(rows);
    if (value) save.mutate(value, { onSuccess: () => setRows(value.map(toRow)) });
  };

  const removeRow = async () => {
    if (removing === null) return;
    const next = rows.filter((_, j) => j !== removing);
    if (!rows[removing].key) {
      setRows(next);
      return;
    }
    const value = build(next);
    if (!value) throw new Error("fix the other apps first");
    await save.mutateAsync(value);
    setRows(value.map(toRow));
  };

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Added apps</CardTitle>
            <CardDescription>
              Add a new app (for example Snapchat). It shows in the mobile app and website by itself. Only links from the website you enter are
              accepted (for more than one website, use commas).
            </CardDescription>
          </div>
          <Button type="button" variant="outline" onClick={add} disabled={rows.length >= 20}>
            <Plus /> Add app
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No added apps yet. Click &quot;Add app&quot;.</p>}
          {rows.map((r, i) => {
            const price = rupeesToPaise(r.fee);
            const reward = rupeesToPaise(r.reward);
            return (
            <div key={r.key || `new-${i}`} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_7rem_7rem_auto]">
              <Field label="App name" htmlFor={`app-name-${i}`} error={errors[i]?.name}>
                <Input id={`app-name-${i}`} value={r.name} maxLength={40} placeholder="Snapchat" onChange={(e) => update(i, { name: e.target.value })} />
              </Field>
              <Field label="Website" htmlFor={`app-site-${i}`} error={errors[i]?.domains}>
                <Input id={`app-site-${i}`} value={r.domains} placeholder="snapchat.com" onChange={(e) => update(i, { domains: e.target.value })} />
              </Field>
              <Field label="Price per link" htmlFor={`app-fee-${i}`} error={errors[i]?.fee}>
                <RupeeInput id={`app-fee-${i}`} value={r.fee} onChange={(e) => update(i, { fee: e.target.value })} />
              </Field>
              <Field label="Reward per user" htmlFor={`app-reward-${i}`} error={errors[i]?.reward}>
                <RupeeInput id={`app-reward-${i}`} value={r.reward} onChange={(e) => update(i, { reward: e.target.value })} />
              </Field>
              <div className="flex items-end gap-3 pb-1">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={r.enabled} onCheckedChange={(c) => update(i, { enabled: c })} aria-label={`${r.name || "New app"} on or off`} />
                  <span className={r.enabled ? "font-medium text-success" : "text-muted-foreground"}>{r.enabled ? "On" : "Off"}</span>
                </label>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${r.name || "app"}`} onClick={() => setRemoving(i)}>
                  <Trash2 />
                </Button>
              </div>
              <div className="sm:col-span-2 lg:col-span-5">
                <Field label="Task for users (optional)" htmlFor={`app-task-${i}`}>
                  <Input
                    id={`app-task-${i}`}
                    value={r.instructions}
                    maxLength={500}
                    placeholder={`Open the link on ${r.name || "the app"}, do what the creator asks, then upload a screenshot.`}
                    onChange={(e) => update(i, { instructions: e.target.value })}
                  />
                </Field>
              </div>
              {price !== null && reward !== null && reward > 0 && (
                <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-5">
                  <LinkText price={price} reward={reward} platformFee={platformFee} />
                </p>
              )}
            </div>
            );
          })}
          <div>
            <Button type="submit" loading={save.isPending}>
              Save added apps
            </Button>
          </div>
        </CardContent>
      </form>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Remove ${removing !== null ? rows[removing]?.name || "this app" : ""}?`}
        description="Influencers cannot post new links for it. Campaigns already running keep their link and show as Link. To pause it only, turn it Off instead."
        confirmLabel="Remove"
        destructive
        onConfirm={removeRow}
      />
    </Card>
  );
}

/** Taken from inside the price. Influencers see it; users never do. */
function PlatformFeeCard({ saved }: { saved: PlatformFee }) {
  const [type, setType] = React.useState<PlatformFee["type"]>(saved.type);
  const [value, setValue] = React.useState(saved.type === "PERCENT" ? String(saved.value) : paiseToRupeesInput(saved.value));
  const [error, setError] = React.useState<string>();
  const save = useApiAction((v: PlatformFee) => api.put("/admin/config/campaign.platformFee", { value: v }), { success: "Platform fee saved", invalidate });

  const percent = /^\d+$/.test(value.trim()) && Number(value) <= 100 ? Number(value) : null;
  const rupees = rupeesToPaise(value);
  const parsed = type === "PERCENT" ? percent : rupees !== null && rupees >= 0 && rupees <= 10_000_000 ? rupees : null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(parsed === null ? (type === "PERCENT" ? "Enter 0 to 100, without a decimal" : "Enter ₹0 to ₹1,00,000") : undefined);
    if (parsed !== null) save.mutate({ type, value: parsed });
  };
  const example = parsed === null ? null : platformFeeOn(10_000, { type, value: parsed });

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Platform fee</CardTitle>
          <CardDescription>Your part of the price, taken first. The influencer pays nothing extra. Only the influencer sees it, users never do. 0 = no fee.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
            <Field label="Fee type" htmlFor="pf-type">
              <NativeSelect
                id="pf-type"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as PlatformFee["type"]);
                  setValue("0");
                  setError(undefined);
                }}
              >
                <option value="FIXED">Fixed ₹ per link</option>
                <option value="PERCENT">Percent of the price</option>
              </NativeSelect>
            </Field>
            <Field label={type === "PERCENT" ? "Percent (%)" : "Amount"} htmlFor="pf-value" error={error}>
              {type === "PERCENT" ? (
                <Input id="pf-value" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!!error} />
              ) : (
                <RupeeInput id="pf-value" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!!error} />
              )}
            </Field>
          </div>
          {example !== null && (
            <p className="text-sm text-muted-foreground">
              Example: influencer pays {formatINR(10_000)} → you take <span className="font-medium text-foreground">{formatINR(example)}</span> and {formatINR(10_000 - example)} is left.
            </p>
          )}
          <div>
            <Button type="submit" loading={save.isPending}>
              Save platform fee
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}

function PricesContent() {
  const { data, isLoading, error, refetch } = useApiQuery<SystemConfigEntry[]>("/admin/config", undefined, { refetchInterval: false });
  if (isLoading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  const get = (key: string) => data.data.find((c) => c.key === key)?.value;
  const fees = (get("campaign.feesPaise") ?? {}) as Partial<Record<string, number>>;
  const enabled = (get("campaign.platformsEnabled") ?? {}) as Partial<Record<string, boolean>>;
  const custom = (get("campaign.customPlatforms") ?? []) as SavedApp[];
  const rewards = (get("campaign.rewardsPaise") ?? {}) as Partial<Record<RewardKey, number>>;
  const tasks = (get("campaign.countTasks") ?? {}) as Partial<Record<CountTaskKey, Record<string, unknown>>>;
  const platformFee: PlatformFee = { type: "FIXED", value: 0, ...((get("campaign.platformFee") ?? {}) as Partial<PlatformFee>) };
  const counted: string[] = COUNT_TASKS.filter(({ key }) => tasks[key]?.enabled).map(({ key }) => TASK_APP[key]);
  const shares = COUNT_TASKS.filter(({ key }) => tasks[key]?.enabled).map(({ key, title }) => {
    const people = { ...COUNT_DEFAULTS[key], ...upgradeOld(tasks[key]) }.size;
    const price = fees[TASK_APP[key]] ?? 10_000;
    return { key, title, people, rewardPaise: Math.floor((price - platformFeeOn(price, platformFee)) / people) };
  });
  const uncounted: UncountedRule = (app) => {
    if (counted.includes(app)) return null;
    const reward = app === "GOOGLE_REVIEW" ? (rewards.GOOGLE_VISIT ?? 1000) : (rewards[app as RewardKey] ?? 1000);
    return reward > 0 ? reward : null;
  };
  const receiver = { upiId: "", payeeName: "", bankDetails: "", ...((get("payment.receiver") ?? {}) as Partial<PaymentReceiver>) };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <PricesCard fees={fees} enabled={enabled} uncounted={uncounted} platformFee={platformFee} />
      <ReceiverCard receiver={receiver} />
      <div className="lg:col-span-2">
        <PlatformFeeCard saved={platformFee} />
      </div>
      <div className="lg:col-span-2">
        <CountTasksCard saved={tasks} fees={fees} platformFee={platformFee} />
      </div>
      <div className="lg:col-span-2">
        <AddedAppsCard saved={custom} platformFee={platformFee} />
      </div>
      <div className="lg:col-span-2">
        <RewardsCard rewards={rewards} counted={counted} shares={shares} />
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
