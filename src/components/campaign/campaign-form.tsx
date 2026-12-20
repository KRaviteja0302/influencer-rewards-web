"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Image as ImageIcon, LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Label, Textarea } from "@/components/ui/input";
import { api, errorMessage, isApiError } from "@/lib/api";
import { formatINR, istDayOffset, istDayToISO, toISTDateInput } from "@/lib/format";
import type { Campaign } from "@/lib/types";
import { ALL_PLATFORMS, detectPlatform, getCustomApps, isRewardFree, PLATFORM_LABELS, type CampaignPlatform } from "@/lib/campaign-platform";
import type { CampaignTarget, CountTaskOption, PriceChoice } from "@/lib/types";
import { PlatformLabel } from "./platform-label";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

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
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "End date must be on or after the start date" });
    }
  });

export type CampaignFormValues = z.infer<typeof campaignSchema>;

/** "100 likes & comments" or "50 people (Short video)". */
export function targetText(t: { task: string; count: number }) {
  if (t.task === "INSTAGRAM_LIKE") return `${t.count} likes & comments`;
  return `${t.count} people (${t.task === "YOUTUBE_SHORT" ? "Short video" : "Long video"})`;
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
  /** Text for a count price, with the platform fee and wallet check. */
  priceNote?: (choice: PriceChoice) => React.ReactNode;
  /** Extra line under the link, e.g. the price for this app. */
  linkNote?: (platform: CampaignPlatform) => React.ReactNode;
  submitLabel: string;
  onSubmit: (payload: ReturnType<typeof formValuesToPayload> & { target?: CampaignTarget }) => Promise<unknown>;
  onCancel: () => void;
}) {
  const tasksFor = React.useCallback((link: string) => countTasks.filter((t) => t.platform === detectPlatform(link)), [countTasks]);
  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: initial ?? {
      title: "",
      description: "",
      instructions: "",
      reelUrl: "",
      imageUrl: "",
      startDate: istDayOffset(0),
      endDate: istDayOffset(30),
    },
  });
  const { errors, isSubmitting } = form.formState;
  const [imageUrl, link] = useWatch({ control: form.control, name: ["imageUrl", "reelUrl"] });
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
  const submit = form.handleSubmit(async (v) => {
    if (countError) return;
    try {
      const payload = formValuesToPayload(v);
      await onSubmit(chosen ? { ...payload, target: { task: chosen.task, count } } : payload);
    } catch (e) {
      if (isApiError(e)) {
        const fieldErrors = e.fieldErrors;
        let applied = false;
        for (const [k, msg] of Object.entries(fieldErrors)) {
          const name = k as keyof CampaignFormValues;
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
                {chosen.task === "INSTAGRAM_LIKE" && "Each user likes the post and writes a comment. "}
                {picked && (
                  <>
                    {count} {chosen.unit}: {priceNote?.(picked) ?? <span className="font-semibold">{formatINR(picked.pricePaise)}</span>}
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
          <CardTitle>Schedule</CardTitle>
          <CardDescription>Dates are in IST.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date" htmlFor="c-start" error={errors.startDate?.message}>
            <Input id="c-start" type="date" aria-invalid={!!errors.startDate} {...form.register("startDate")} />
          </Field>
          <Field label="End date" htmlFor="c-end" error={errors.endDate?.message}>
            <Input id="c-end" type="date" aria-invalid={!!errors.endDate} {...form.register("endDate")} />
          </Field>
        </CardContent>
      </Card>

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
