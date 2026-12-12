"use client";

import * as React from "react";
import { PACKAGE_THEMES, PackageCard } from "@/components/admin/package-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, RupeeInput, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/misc";
import { useApiAction } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/format";
import type { Package, PackageInput, PackageTheme } from "@/lib/types";

export interface PackageDraft {
  name: string;
  tagline: string;
  price: string;
  days: string;
  /** Empty = unlimited. */
  maxLive: string;
  features: string;
  badge: string;
  theme: PackageTheme;
  sortOrder: string;
  isActive: boolean;
}

export function toDraft(p: Package | null): PackageDraft {
  return {
    name: p?.name ?? "",
    tagline: p?.tagline ?? "",
    price: p ? paiseToRupeesInput(p.pricePaise) : "",
    days: String(p?.durationDays ?? 30),
    maxLive: p ? String(p.maxLiveCampaigns ?? "") : "1",
    features: p?.features.join("\n") ?? "",
    badge: p?.badge ?? "",
    theme: p?.theme ?? "VIOLET",
    sortOrder: String(p?.sortOrder ?? 0),
    isActive: p?.isActive ?? true,
  };
}

const splitFeatures = (text: string) => text.split("\n").map((f) => f.trim()).filter(Boolean);

/** Returns the request body, or the messages to show under each field. */
export function parseDraft(d: PackageDraft): { body: PackageInput } | { errors: Partial<Record<keyof PackageDraft, string>> } {
  const errors: Partial<Record<keyof PackageDraft, string>> = {};
  const pricePaise = d.price.trim() === "" ? null : rupeesToPaise(d.price);
  const durationDays = Number(d.days);
  const sortOrder = Number(d.sortOrder);
  const maxLiveCampaigns = d.maxLive.trim() === "" ? null : Number(d.maxLive);
  const features = splitFeatures(d.features);
  if (d.name.trim().length < 2) errors.name = "Enter at least 2 characters";
  if (pricePaise === null || pricePaise < 0 || pricePaise > 100_000_000) errors.price = "Enter an amount from ₹0 to ₹10,00,000";
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 3650) errors.days = "Enter 1 to 3650 days";
  if (maxLiveCampaigns !== null && (!Number.isInteger(maxLiveCampaigns) || maxLiveCampaigns < 1 || maxLiveCampaigns > 1000)) errors.maxLive = "Enter 1 to 1000, or leave empty";
  if (features.length > 10) errors.features = "Add up to 10 lines";
  else if (features.some((f) => f.length > 120)) errors.features = "Keep each line under 120 characters";
  if (d.sortOrder.trim() === "" || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 1000) errors.sortOrder = "Enter 0 to 1000";
  if (Object.keys(errors).length || pricePaise === null) return { errors };
  return {
    body: {
      name: d.name.trim(),
      tagline: d.tagline.trim() || null,
      pricePaise,
      durationDays,
      maxLiveCampaigns,
      features,
      badge: d.badge.trim() || null,
      theme: d.theme,
      sortOrder,
      isActive: d.isActive,
    },
  };
}

/** Mount with a new `key` each time it opens so the form starts from `pkg`. */
export function PackageFormDialog({ pkg, onClose }: { pkg: Package | null; onClose: () => void }) {
  const [draft, setDraft] = React.useState(() => toDraft(pkg));
  const [errors, setErrors] = React.useState<Partial<Record<keyof PackageDraft, string>>>({});
  const save = useApiAction((body: PackageInput) => (pkg ? api.put(`/admin/packages/${pkg.id}`, body) : api.post("/admin/packages", body)), {
    success: pkg ? "Package saved" : "Package created",
    invalidate: ["/admin/packages"],
    onSuccess: onClose,
  });

  const set = <K extends keyof PackageDraft>(k: K, v: PackageDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = parseDraft(draft);
    if ("errors" in r) setErrors(r.errors);
    else save.mutate(r.body);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <form onSubmit={submit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>{pkg ? "Edit package" : "New package"}</DialogTitle>
            <DialogDescription>The card preview shows how it looks in the app.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 md:grid-cols-[1fr_260px]">
            <div className="grid content-start gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="p-name" error={errors.name}>
                <Input id="p-name" value={draft.name} maxLength={60} placeholder="Growth" aria-invalid={!!errors.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label="Badge (optional)" htmlFor="p-badge">
                <Input id="p-badge" value={draft.badge} maxLength={24} placeholder="Most popular" onChange={(e) => set("badge", e.target.value)} />
              </Field>
              <Field label="Short line (optional)" htmlFor="p-tagline" className="sm:col-span-2">
                <Input id="p-tagline" value={draft.tagline} maxLength={140} placeholder="For creators posting every week" onChange={(e) => set("tagline", e.target.value)} />
              </Field>
              <Field label="Price" htmlFor="p-price" error={errors.price}>
                <RupeeInput id="p-price" value={draft.price} placeholder="1499" aria-invalid={!!errors.price} onChange={(e) => set("price", e.target.value)} />
              </Field>
              <Field label="Valid for (days)" htmlFor="p-days" error={errors.days}>
                <Input id="p-days" inputMode="numeric" value={draft.days} aria-invalid={!!errors.days} onChange={(e) => set("days", e.target.value)} />
              </Field>
              <Field label="Live campaigns at one time" htmlFor="p-max" error={errors.maxLive} hint="Instagram, YouTube, Facebook and Google together. Leave empty for unlimited." className="sm:col-span-2">
                <Input id="p-max" inputMode="numeric" value={draft.maxLive} placeholder="Unlimited" aria-invalid={!!errors.maxLive} onChange={(e) => set("maxLive", e.target.value)} />
              </Field>
              <Field label="What else they get (one per line)" htmlFor="p-features" error={errors.features} className="sm:col-span-2">
                <Textarea id="p-features" rows={5} value={draft.features} placeholder={"Daily click report\nPhone support"} aria-invalid={!!errors.features} onChange={(e) => set("features", e.target.value)} />
              </Field>
              <Field label="Colour" htmlFor="p-theme" className="content-start">
                <NativeSelect id="p-theme" value={draft.theme} onChange={(e) => set("theme", e.target.value as PackageTheme)}>
                  {Object.entries(PACKAGE_THEMES).map(([k, t]) => (
                    <option key={k} value={k}>
                      {t.label}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Position" htmlFor="p-sort" error={errors.sortOrder} hint="Lower numbers show first">
                <Input id="p-sort" inputMode="numeric" value={draft.sortOrder} aria-invalid={!!errors.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
              </Field>
              <label className="flex items-center gap-3 text-sm font-medium sm:col-span-2">
                <Switch checked={draft.isActive} onCheckedChange={(v) => set("isActive", v)} />
                Show in the app
              </label>
            </div>
            <PackageCard
              className="self-start"
              pkg={{
                name: draft.name,
                tagline: draft.tagline,
                pricePaise: rupeesToPaise(draft.price) ?? 0,
                durationDays: Number(draft.days) || 0,
                maxLiveCampaigns: draft.maxLive.trim() === "" ? null : Number(draft.maxLive) || 0,
                features: splitFeatures(draft.features),
                badge: draft.badge,
                theme: draft.theme,
              }}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              {pkg ? "Save package" : "Create package"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
