"use client";

/* eslint-disable @next/next/no-img-element -- small previews of uploaded pictures */
import * as React from "react";
import { ExternalLink, ImagePlus, Trash2 } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api";
import type { WebsiteContent } from "@/lib/types";
import { checkWebsite } from "@/lib/website-checks";
import { ContactCard } from "../settings/contact-card";
import { toast } from "sonner";

const KEYS: (keyof WebsiteContent)[] = [
  "phone",
  "whatsapp",
  "instagramUrl",
  "youtubeUrl",
  "facebookUrl",
  "refundUrl",
  "appUrl",
  "heroImageUrl",
  "aboutImageUrl",
];

function pick(data: Partial<WebsiteContent> | undefined): WebsiteContent {
  return Object.fromEntries(
    KEYS.map((k) => [k, typeof data?.[k] === "string" ? data[k] : ""]),
  ) as unknown as WebsiteContent;
}

function ImagePicker({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024)
      return toast.error("The picture must be 5 MB or less");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.upload<{ url: string }>(
        "/admin/website/image",
        fd,
      );
      onChange(data.url);
      toast.success("Picture uploaded. Press Save to show it on the website.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-4 rounded-lg border border-dashed p-3">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
          {value ? (
            <img src={value} alt="" className="size-full object-contain" />
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" />
          )}
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{hint}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={busy}
              onClick={() => ref.current?.click()}
            >
              <ImagePlus /> {value ? "Change picture" : "Upload picture"}
            </Button>
            {value && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onChange("")}
              >
                <Trash2 /> Remove
              </Button>
            )}
          </div>
        </div>
        <input
          ref={ref}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label={label}
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}

function WebsiteForm({ initial }: { initial: WebsiteContent }) {
  const [v, setV] = React.useState(initial);
  const [errors, setErrors] = React.useState<
    Partial<Record<keyof WebsiteContent, string>>
  >({});
  const save = useApiAction(
    (value: WebsiteContent) =>
      api.put("/admin/config/website.content", { value }),
    {
      success: "Saved. The website shows it within a few minutes.",
      invalidate: ["/admin/config", "/website"],
    },
  );
  const set =
    (k: keyof WebsiteContent) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setV((o) => ({ ...o, [k]: e.target.value }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, x.trim()]),
    ) as unknown as WebsiteContent;
    const found = checkWebsite(trimmed);
    setErrors(found);
    if (!Object.keys(found).length) save.mutate(trimmed);
  };
  const text = (
    k: keyof WebsiteContent,
    label: string,
    placeholder: string,
    hint?: string,
  ) => (
    <Field label={label} htmlFor={`ws-${k}`} error={errors[k]} hint={hint}>
      <Input
        id={`ws-${k}`}
        value={v[k]}
        placeholder={placeholder}
        maxLength={500}
        onChange={set(k)}
        aria-invalid={!!errors[k]}
      />
    </Field>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Phone and social links</CardTitle>
          <CardDescription>
            Shown in the Contact part and the footer of the website. Leave a box
            empty to hide it.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {text("phone", "Phone number", "+91 98765 43210")}
          {text("whatsapp", "WhatsApp number", "+91 98765 43210")}
          {text(
            "instagramUrl",
            "Instagram page",
            "https://instagram.com/yourpage",
          )}
          {text(
            "youtubeUrl",
            "YouTube channel",
            "https://youtube.com/@yourchannel",
          )}
          {text(
            "facebookUrl",
            "Facebook page",
            "https://facebook.com/yourpage",
          )}
          {text(
            "appUrl",
            "App download link",
            "https://play.google.com/store/apps/details?id=…",
            "Shown as “Get the app” in the footer",
          )}
          {text(
            "refundUrl",
            "Refund policy link",
            "https://…",
            "Only if you have a refund page",
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Pictures</CardTitle>
          <CardDescription>
            Until you upload one, the website shows a drawn picture. JPG, PNG or
            WebP, up to 5 MB. A see-through PNG/WebP looks best.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <ImagePicker
            label="Top picture (hero)"
            hint="The creator picture at the top, next to “Grow Your Brand”."
            value={v.heroImageUrl}
            onChange={(url) => setV((o) => ({ ...o, heroImageUrl: url }))}
          />
          <ImagePicker
            label="About us picture"
            hint="Shown next to “We Make Brands Go Viral”."
            value={v.aboutImageUrl}
            onChange={(url) => setV((o) => ({ ...o, aboutImageUrl: url }))}
          />
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={save.isPending}>
          Save website settings
        </Button>
        <Button asChild variant="outline">
          <a href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink /> Open the website
          </a>
        </Button>
      </div>
    </form>
  );
}

function WebsiteSettings() {
  const { data } = useApiQuery<Partial<WebsiteContent>>("/website", undefined, {
    refetchInterval: false,
  });
  if (!data?.data) return null;
  return <WebsiteForm initial={pick(data.data)} />;
}

export default function WebsitePage() {
  return (
    <RequirePermission permission="CONFIG_MANAGE">
      <PageHeader
        title="Website settings"
        description="Everything the public website go-viral.co.in shows that you can change."
      />
      <div className="space-y-6">
        <ContactCard />
        <WebsiteSettings />
      </div>
    </RequirePermission>
  );
}
