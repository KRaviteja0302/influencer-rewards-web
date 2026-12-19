"use client";

import * as React from "react";
import { type Resolver, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Image as ImageIcon, LoaderCircle, Plus, Trash, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Label, NativeSelect, RupeeInput, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/misc";
import { api, errorMessage, isApiError } from "@/lib/api";
import { formatINR, humanize, istDayOffset, istDayToISO, paiseToRupeesInput, rupeesToPaise, toISTDateInput } from "@/lib/format";
import { ACTIVITY_TYPES, type ActivityType, type Campaign } from "@/lib/types";
import { ALL_PLATFORMS, detectPlatform, getCustomApps, isRewardFree, PLATFORM_LABELS, type CampaignPlatform } from "@/lib/campaign-platform";
import type { CampaignTarget, CountTaskOption } from "@/lib/types";
import { PlatformLabel } from "./platform-label";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const rupees = (label: string) =>
  z.string().refine((v) => {
    const p = rupeesToPaise(v);
    return p !== null && p > 0;
  }, `${label} must be a positive amount (up to 2 decimals)`);

const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES as [ActivityType, ...ActivityType[]]),
  title: z.string().trim().min(3, "Title is too short").max(150, "Max 150 characters"),
  instructions: z.string().trim().max(1000, "Max 1000 characters"),
  reward: rupees("Reward"),
  requiresEvidence: z.boolean(),
  maxPerUser: z.string().regex(/^\d+$/, "Whole number").refine((v) => Number(v) >= 1 && Number(v) <= 100, "Between 1 and 100"),
});

export const campaignSchema = z
  .object({
    title: z.string().trim().min(3, "Title is too short").max(150, "Max 150 characters"),
    description: z.string().trim().min(10, "Describe the campaign (min 10 characters)").max(5000, "Max 5000 characters"),
    instructions: z.string().trim().max(5000, "Max 5000 characters"),
    reelUrl: z
      .string()
      .trim()
      .refine((v) => detectPlatform(v) !== null, "Use a link from an app we support (Instagram, YouTube, Facebook, X, Google Maps …)"),
    imageUrl: z.string(),
    startDate: z.string().min(1, "Pick a start date"),
    endDate: z.string().min(1, "Pick an end date"),
    budget: rupees("Budget"),
    activities: z.array(activitySchema).min(1, "Add at least one eligible activity"),
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "End date must be on or after the start date" });
    }
    const budget = rupeesToPaise(v.budget) ?? 0;
    const maxReward = Math.max(0, ...v.activities.map((a) => rupeesToPaise(a.reward) ?? 0));
    if (budget > 0 && maxReward > budget) {
      ctx.addIssue({ code: "custom", path: ["budget"], message: `Budget must cover at least one reward (${formatINR(maxReward)})` });
    }
    const seen = new Set<string>();
    v.activities.forEach((a, i) => {
      if (a.type !== "CUSTOM" && seen.has(a.type)) {
        ctx.addIssue({ code: "custom", path: ["activities", i, "type"], message: "This activity type is already added" });
      }
      seen.add(a.type);
    });
  });

export type CampaignFormValues = z.infer<typeof campaignSchema>;

/** Google review campaigns have no reward, so the hidden budget and activity fields are not checked. */
const reviewSchema = campaignSchema.safeExtend({
  budget: z.string(),
  activities: z.array(activitySchema.extend({ reward: z.string(), title: z.string(), maxPerUser: z.string() })),
});

/** Google reviews and count-based campaigns set their own budget and tasks, so those fields are not checked. */
const makeResolver =
  (simple: (link: string) => boolean): Resolver<CampaignFormValues> =>
  (values, context, options) =>
    zodResolver(simple(values.reelUrl) ? reviewSchema : campaignSchema)(values, context, options);

/** "100 likes" or "50 people (Short video)". */
export function targetText(t: { task: string; count: number }) {
  if (t.task === "INSTAGRAM_LIKE") return `${t.count} likes`;
  return `${t.count} people (${t.task === "YOUTUBE_SHORT" ? "Short video" : "Long video"})`;
}

const DEFAULT_TITLES: Record<ActivityType, string> = {
  LINK_CLICK: "Open the post via the tracking link",
  WATCH_REEL: "Watch the full video",
  LIKE: "Like the post",
  COMMENT: "Comment on the post",
  SHARE: "Share the post",
  FOLLOW: "Follow the creator",
  SAVE: "Save the post",
  CUSTOM: "Custom task",
};

function newActivity(type: ActivityType = "LIKE"): CampaignFormValues["activities"][number] {
  return { type, title: DEFAULT_TITLES[type], instructions: "", reward: "", requiresEvidence: type !== "LINK_CLICK", maxPerUser: "1" };
}

export function campaignToFormValues(c: Campaign): CampaignFormValues {
  return {
    title: c.title,
    description: c.description,
    instructions: c.instructions ?? "",
    reelUrl: c.reelUrl,
    imageUrl: c.imageUrl ?? "",
    startDate: toISTDateInput(c.startDate),
    endDate: toISTDateInput(c.endDate),
    budget: paiseToRupeesInput(c.budget?.totalPaise),
    activities: (c.activities ?? []).map((a) => ({
      type: a.type,
      title: a.title,
      instructions: a.instructions ?? "",
      reward: paiseToRupeesInput(a.rewardPaise),
      requiresEvidence: a.requiresEvidence,
      maxPerUser: String(a.maxPerUser ?? 1),
    })),
  };
}

export function formValuesToPayload(v: CampaignFormValues) {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    instructions: v.instructions.trim() || undefined,
    reelUrl: v.reelUrl.trim(),
    imageUrl: v.imageUrl || undefined,
    startDate: istDayToISO(v.startDate, "start"),
    endDate: istDayToISO(v.endDate, "end"),
    // The server adds the single reward-free "write a review" activity itself.
    ...(isRewardFree(detectPlatform(v.reelUrl))
      ? {}
      : {
          budgetPaise: rupeesToPaise(v.budget) ?? 0,
          activities: v.activities.map((a) => ({
            type: a.type,
            title: a.title.trim(),
            instructions: a.instructions.trim() || undefined,
            rewardPaise: rupeesToPaise(a.reward) ?? 0,
            requiresEvidence: a.requiresEvidence,
            maxPerUser: Number(a.maxPerUser),
          })),
        }),
  };
}

function ImageUpload({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast.error("Use a JPG, PNG or WebP image");
    if (file.size > MAX_IMAGE_BYTES) return toast.error("Image must be 5 MB or smaller");
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.upload<{ url: string }>("/campaigns/upload-image", fd);
      onChange(data.url);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- uploaded campaign image
          <img src={value} alt="Campaign cover" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-8 text-muted-foreground" />
        )}
      </div>
      <div className="space-y-2">
        <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(",")} className="sr-only" id="campaign-image" onChange={(e) => onFile(e.target.files?.[0])} />
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />} {value ? "Replace image" : "Upload image"}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")} disabled={uploading}>
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB. Square images look best.</p>
      </div>
    </div>
  );
}

export function CampaignForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  linkNote,
  countTasks = [],
  fixedTarget,
  priceNote,
}: {
  initial?: CampaignFormValues;
  /** Count-based tasks switched on by the admin (new campaigns). */
  countTasks?: CountTaskOption[];
  /** Editing a count-based campaign: its count cannot change. */
  fixedTarget?: CampaignTarget | null;
  /** Total for a count price, with the platform fee and wallet check. */
  priceNote?: (pricePaise: number) => React.ReactNode;
  /** Extra line under the link, e.g. the price for this app. */
  linkNote?: (platform: CampaignPlatform) => React.ReactNode;
  submitLabel: string;
  onSubmit: (payload: ReturnType<typeof formValuesToPayload> & { target?: CampaignTarget }) => Promise<unknown>;
  onCancel: () => void;
}) {
  const tasksFor = React.useCallback((link: string) => countTasks.filter((t) => t.platform === detectPlatform(link)), [countTasks]);
  const resolver = React.useMemo(
    () => makeResolver((link) => isRewardFree(detectPlatform(link)) || !!fixedTarget || tasksFor(link).length > 0),
    [fixedTarget, tasksFor],
  );
  const form = useForm<CampaignFormValues>({
    resolver,
    defaultValues: initial ?? {
      title: "",
      description: "",
      instructions: "",
      reelUrl: "",
      imageUrl: "",
      startDate: istDayOffset(0),
      endDate: istDayOffset(30),
      budget: "",
      activities: [newActivity("LIKE")],
    },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "activities" });
  const { errors, isSubmitting } = form.formState;
  const [imageUrl, activities, budget, link] = useWatch({ control: form.control, name: ["imageUrl", "activities", "budget", "reelUrl"] });
  const platform = detectPlatform(link ?? "");
  const options = tasksFor(link ?? "");
  const [taskChoice, setTaskChoice] = React.useState<string>("");
  const [countText, setCountText] = React.useState("");
  const isShortLink = /youtube\.com\/shorts\//i.test(link ?? "");
  const chosen = options.find((o) => o.task === taskChoice) ?? options.find((o) => (isShortLink ? o.task === "YOUTUBE_SHORT" : o.task !== "YOUTUBE_SHORT")) ?? options[0];
  // Choices like "50 likes ₹20", "100 likes ₹40" come from the admin's settings.
  const choices = chosen?.options ?? [];
  const picked = choices.find((o) => String(o.count) === countText) ?? choices[0];
  const count = picked?.count ?? 0;
  const countError = chosen && !picked ? "This task is not ready yet. Please try again later" : undefined;
  // Google reviews and count-based campaigns: no budget and activity fields.
  const rewardFree = isRewardFree(platform) || !!chosen || !!fixedTarget;

  const budgetPaise = rupeesToPaise(budget) ?? 0;
  const perUserMax = (activities ?? []).reduce((s, a) => s + (rupeesToPaise(a.reward) ?? 0) * (Number(a.maxPerUser) || 0), 0);

  const submit = form.handleSubmit(async (v) => {
    if (countError) return;
    try {
      const payload = formValuesToPayload(v);
      if (chosen || fixedTarget) {
        delete (payload as { budgetPaise?: number }).budgetPaise;
        delete (payload as { activities?: unknown }).activities;
      }
      await onSubmit(chosen ? { ...payload, target: { task: chosen.task, count } } : payload);
    } catch (e) {
      if (isApiError(e)) {
        const fieldErrors = e.fieldErrors;
        const map: Record<string, keyof CampaignFormValues> = { budgetPaise: "budget" };
        let applied = false;
        for (const [k, msg] of Object.entries(fieldErrors)) {
          const name = (map[k] ?? k) as keyof CampaignFormValues;
          if (name in form.getValues()) {
            form.setError(name, { message: msg });
            applied = true;
          }
        }
        if (!applied) toast.error(errorMessage(e));
      } else {
        toast.error(errorMessage(e));
      }
    }
  });

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Campaign details</CardTitle>
          <CardDescription>What users see in the app before they take part.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label="Title" htmlFor="c-title" error={errors.title?.message}>
            <Input id="c-title" maxLength={150} aria-invalid={!!errors.title} {...form.register("title")} />
          </Field>
          <Field label="Link" htmlFor="c-reel" error={errors.reelUrl?.message} hint={`Link from ${[...ALL_PLATFORMS.map((p) => (p === "GOOGLE_REVIEW" ? "Google Maps" : PLATFORM_LABELS[p].label)), ...getCustomApps().map((c) => c.name)].join(", ")}`}>
            <Input id="c-reel" type="url" inputMode="url" placeholder="https://…" aria-invalid={!!errors.reelUrl} {...form.register("reelUrl")} />
          </Field>
          {platform && (
            <p className="-mt-2 flex flex-wrap items-center gap-1.5 text-sm">
              <PlatformLabel platform={platform} />
              {linkNote?.(platform)}
              {isRewardFree(platform) && (
                <span className="text-muted-foreground">No reward is paid, because Google does not allow paid reviews. Users send a screenshot of their review.</span>
              )}
            </p>
          )}
          {fixedTarget && <p className="-mt-2 text-sm text-muted-foreground">This campaign is for {targetText(fixedTarget)}. The count cannot be changed.</p>}
          {chosen && (
            <div className="grid gap-3 rounded-lg border bg-muted/40 p-4 sm:grid-cols-2">
              {options.length > 1 && (
                <Field label="Video type" htmlFor="c-task">
                  <select
                    id="c-task"
                    className="h-9 rounded-md border bg-background px-3 text-sm"
                    value={chosen.task}
                    onChange={(e) => setTaskChoice(e.target.value)}
                  >
                    {options.map((o) => (
                      <option key={o.task} value={o.task}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {choices.length > 1 ? (
                <Field label={`How many ${chosen.unit}?`} htmlFor="c-count" error={countError}>
                  <select id="c-count" className="h-9 rounded-md border bg-background px-3 text-sm" value={String(count)} onChange={(e) => setCountText(e.target.value)}>
                    {choices.map((o) => (
                      <option key={o.count} value={String(o.count)}>
                        {o.count} {chosen.unit} – {formatINR(o.pricePaise)}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                countError && <p className="text-sm text-destructive">{countError}</p>
              )}
              <p className="text-sm sm:col-span-2">
                {chosen.task === "YOUTUBE_LONG" && `Each user likes, comments and watches at least ${chosen.watchMinutes} minutes. `}
                {chosen.task === "YOUTUBE_SHORT" && "Each user watches the Short and comments. "}
                {chosen.task === "INSTAGRAM_LIKE" && "Each user likes the post. "}
                {picked && (
                  <>
                    {count} {chosen.unit}: {priceNote?.(picked.pricePaise) ?? <span className="font-semibold">{formatINR(picked.pricePaise)}</span>}
                  </>
                )}
              </p>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>Cover image</Label>
            <ImageUpload value={imageUrl} onChange={(url) => form.setValue("imageUrl", url, { shouldDirty: true })} />
          </div>
          <Field label="Description" htmlFor="c-desc" error={errors.description?.message}>
            <Textarea id="c-desc" rows={4} maxLength={5000} aria-invalid={!!errors.description} {...form.register("description")} />
          </Field>
          <Field label="Instructions (optional)" htmlFor="c-instr" error={errors.instructions?.message} hint="Step-by-step guidance for participants.">
            <Textarea id="c-instr" rows={3} maxLength={5000} {...form.register("instructions")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{rewardFree ? "Schedule" : <>Schedule &amp; budget</>}</CardTitle>
          <CardDescription>Dates are in IST.{!rewardFree && " The campaign stops accepting activity when the budget runs out."}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <Field label="Start date" htmlFor="c-start" error={errors.startDate?.message}>
            <Input id="c-start" type="date" aria-invalid={!!errors.startDate} {...form.register("startDate")} />
          </Field>
          <Field label="End date" htmlFor="c-end" error={errors.endDate?.message}>
            <Input id="c-end" type="date" aria-invalid={!!errors.endDate} {...form.register("endDate")} />
          </Field>
          {!rewardFree && (
              <Field label="Total budget" htmlFor="c-budget" error={errors.budget?.message}>
                <RupeeInput id="c-budget" placeholder="5000" aria-invalid={!!errors.budget} {...form.register("budget")} />
              </Field>
            )}
            {!rewardFree && budgetPaise > 0 && perUserMax > 0 && (
              <p className="text-sm text-muted-foreground sm:col-span-3">
                A user completing every activity earns up to <span className="font-medium text-foreground">{formatINR(perUserMax)}</span>. Your budget covers about{" "}
                <span className="font-medium text-foreground">{Math.floor(budgetPaise / perUserMax).toLocaleString("en-IN")}</span> fully-engaged users.
              </p>
            )}
          </CardContent>
        </Card>

        {!rewardFree && (
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle>Eligible activities</CardTitle>
              <CardDescription>Rewards are paid only after an admin verifies the user&apos;s evidence.</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => append(newActivity("COMMENT"))} disabled={fields.length >= 8}>
              <Plus /> Add activity
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {typeof errors.activities?.message === "string" && <p className="text-sm text-destructive">{errors.activities.message}</p>}
            {fields.map((f, i) => {
              const e = errors.activities?.[i];
              return (
                <div key={f.id} className="space-y-3 rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Activity {i + 1}</p>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove activity ${i + 1}`} onClick={() => remove(i)} disabled={fields.length <= 1}>
                      <Trash />
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[180px_1fr_140px]">
                    <Field label="Type" htmlFor={`a-type-${i}`} error={e?.type?.message}>
                      <NativeSelect
                        id={`a-type-${i}`}
                        {...form.register(`activities.${i}.type`, {
                          onChange: (ev: React.ChangeEvent<HTMLSelectElement>) => {
                            const t = ev.target.value as ActivityType;
                            const current = form.getValues(`activities.${i}.title`);
                            if (!current || Object.values(DEFAULT_TITLES).includes(current)) form.setValue(`activities.${i}.title`, DEFAULT_TITLES[t]);
                          },
                        })}
                      >
                        {ACTIVITY_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {humanize(t)}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                    <Field label="Title shown to users" htmlFor={`a-title-${i}`} error={e?.title?.message}>
                      <Input id={`a-title-${i}`} maxLength={150} aria-invalid={!!e?.title} {...form.register(`activities.${i}.title`)} />
                    </Field>
                    <Field label="Reward per user" htmlFor={`a-reward-${i}`} error={e?.reward?.message}>
                      <RupeeInput id={`a-reward-${i}`} placeholder="10" aria-invalid={!!e?.reward} {...form.register(`activities.${i}.reward`)} />
                    </Field>
                  </div>
                  <Field label="Instructions (optional)" htmlFor={`a-instr-${i}`} error={e?.instructions?.message}>
                    <Input id={`a-instr-${i}`} maxLength={1000} {...form.register(`activities.${i}.instructions`)} />
                  </Field>
                  <div className="flex flex-wrap items-end gap-6">
                    <Field label="Max per user" htmlFor={`a-max-${i}`} error={e?.maxPerUser?.message} className="w-28">
                      <Input id={`a-max-${i}`} inputMode="numeric" {...form.register(`activities.${i}.maxPerUser`)} />
                    </Field>
                    <label className="flex items-center gap-2 pb-2 text-sm">
                      <Switch
                        checked={activities?.[i]?.requiresEvidence ?? true}
                        onCheckedChange={(v) => form.setValue(`activities.${i}.requiresEvidence`, v, { shouldDirty: true })}
                      />
                      Require screenshot evidence
                    </label>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
