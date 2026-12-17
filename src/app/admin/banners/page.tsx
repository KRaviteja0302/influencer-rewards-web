"use client";

import * as React from "react";
import { GalleryHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { BANNER_PLATFORMS, BannerCard } from "@/components/admin/banner-card";
import { RequirePermission } from "@/components/layout/guards";
import { ConfirmDialog } from "@/components/shared/dialogs";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Skeleton, Switch } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import type { Banner, BannerInput, BannerPlatform } from "@/lib/types";

const isHttps = (v: string) => URL.canParse(v) && v.startsWith("https://");

function toInput(b: Banner): BannerInput {
  const { platform, title, subtitle, imageUrl, linkUrl, sortOrder, isActive } = b;
  return { platform, title, subtitle, imageUrl, linkUrl, sortOrder, isActive };
}

/** Mount with a new `key` each time it opens so the form starts from `banner`. */
function BannerFormDialog({ banner, onClose }: { banner: Banner | null; onClose: () => void }) {
  const [draft, setDraft] = React.useState({
    platform: banner?.platform ?? ("INSTAGRAM_REELS" as BannerPlatform),
    title: banner?.title ?? "",
    subtitle: banner?.subtitle ?? "",
    imageUrl: banner?.imageUrl ?? "",
    linkUrl: banner?.linkUrl ?? "",
    sortOrder: String(banner?.sortOrder ?? 0),
    isActive: banner?.isActive ?? true,
  });
  type Key = keyof typeof draft;
  const [errors, setErrors] = React.useState<Partial<Record<Key, string>>>({});
  const save = useApiAction((body: BannerInput) => (banner ? api.put(`/admin/banners/${banner.id}`, body) : api.post("/admin/banners", body)), {
    success: banner ? "Banner saved" : "Banner created",
    invalidate: ["/admin/banners"],
    onSuccess: onClose,
  });

  const set = <K extends Key>(k: K, v: (typeof draft)[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const imageUrl = draft.imageUrl.trim();
    const linkUrl = draft.linkUrl.trim();
    const sortOrder = Number(draft.sortOrder);
    const next: typeof errors = {};
    if (draft.title.trim().length < 2) next.title = "Enter at least 2 characters";
    if (imageUrl && !isHttps(imageUrl)) next.imageUrl = "Enter a full address starting with https://";
    if (linkUrl && !isHttps(linkUrl)) next.linkUrl = "Enter a full address starting with https://";
    if (draft.sortOrder.trim() === "" || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 1000) next.sortOrder = "Enter 0 to 1000";
    if (Object.keys(next).length) return setErrors(next);
    save.mutate({
      platform: draft.platform,
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim() || null,
      imageUrl: imageUrl || null,
      linkUrl: linkUrl || null,
      sortOrder,
      isActive: draft.isActive,
    });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>{banner ? "Edit banner" : "New banner"}</DialogTitle>
            <DialogDescription>This is how it looks in the app.</DialogDescription>
          </DialogHeader>
          <BannerCard banner={{ ...draft, imageUrl: isHttps(draft.imageUrl.trim()) ? draft.imageUrl.trim() : null }} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="b-platform" className="content-start">
              <NativeSelect id="b-platform" value={draft.platform} onChange={(e) => set("platform", e.target.value as BannerPlatform)}>
                {Object.entries(BANNER_PLATFORMS).map(([k, p]) => (
                  <option key={k} value={k}>
                    {p.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Position" htmlFor="b-sort" error={errors.sortOrder} hint="Lower numbers show first">
              <Input id="b-sort" inputMode="numeric" value={draft.sortOrder} aria-invalid={!!errors.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
            </Field>
          </div>
          <Field label="Title" htmlFor="b-title" error={errors.title}>
            <Input id="b-title" value={draft.title} maxLength={80} aria-invalid={!!errors.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Second line (optional)" htmlFor="b-subtitle">
            <Input id="b-subtitle" value={draft.subtitle} maxLength={160} onChange={(e) => set("subtitle", e.target.value)} />
          </Field>
          <Field label="Link (optional)" htmlFor="b-link" error={errors.linkUrl} hint="Opens when the banner is tapped. Leave empty for a banner that only shows.">
            <Input id="b-link" type="url" value={draft.linkUrl} placeholder="https://" aria-invalid={!!errors.linkUrl} onChange={(e) => set("linkUrl", e.target.value)} />
          </Field>
          <Field label="Picture address (optional)" htmlFor="b-image" error={errors.imageUrl}>
            <Input id="b-image" type="url" value={draft.imageUrl} placeholder="https://" aria-invalid={!!errors.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} />
          </Field>
          <label className="flex items-center gap-3 text-sm font-medium">
            <Switch checked={draft.isActive} onCheckedChange={(v) => set("isActive", v)} />
            Show in the app
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              {banner ? "Save banner" : "Create banner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Banners() {
  const { data, isLoading, error, refetch } = useApiQuery<Banner[]>("/admin/banners");
  const [form, setForm] = React.useState<{ banner: Banner | null } | null>(null);
  const [deleting, setDeleting] = React.useState<Banner | null>(null);
  const invalidate = ["/admin/banners"];
  const toggle = useApiAction((b: Banner) => api.put(`/admin/banners/${b.id}`, { ...toInput(b), isActive: !b.isActive }), { success: "Banner updated", invalidate });
  const remove = useApiAction((id: string) => api.delete(`/admin/banners/${id}`), { success: "Banner deleted", invalidate });
  const banners = data?.data ?? [];
  const newButton = (
    <Button onClick={() => setForm({ banner: null })}>
      <Plus /> New banner
    </Button>
  );

  return (
    <>
      <PageHeader title="Banners" description="Banners that scroll on the influencer home screen in the app." actions={newButton} />
      {error && !data ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : isLoading && !data ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : !banners.length ? (
        <Card>
          <EmptyState icon={GalleryHorizontal} title="No banners yet" description="Create one and it shows at the top of the influencer home screen." action={newButton} />
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {banners.map((b) => (
            <div key={b.id} className="grid gap-3">
              <BannerCard banner={b} className={b.isActive ? undefined : "opacity-50"} />
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={b.isActive} disabled={toggle.isPending} onCheckedChange={() => toggle.mutate(b)} aria-label={`Show ${b.title} in the app`} />
                  {b.isActive ? "In the app" : "Hidden"}
                </label>
                <div className="flex gap-2">
                  <Button size="icon-sm" variant="outline" onClick={() => setForm({ banner: b })} aria-label={`Edit ${b.title}`}>
                    <Pencil />
                  </Button>
                  <Button size="icon-sm" variant="outline" onClick={() => setDeleting(b)} aria-label={`Delete ${b.title}`}>
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this banner?"
        description={deleting ? `“${deleting.title}” disappears from the app.` : undefined}
        confirmLabel="Delete banner"
        destructive
        onConfirm={async () => {
          if (deleting) await remove.mutateAsync(deleting.id);
        }}
      />
      {form && <BannerFormDialog key={form.banner?.id ?? "new"} banner={form.banner} onClose={() => setForm(null)} />}
    </>
  );
}

export default function BannersPage() {
  return (
    <RequirePermission permission="CONFIG_MANAGE">
      <Banners />
    </RequirePermission>
  );
}
