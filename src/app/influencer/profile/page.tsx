"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Camera, ExternalLink, KeyRound, LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { VerificationBanner } from "@/components/campaign/verification-banner";
import { ChangePasswordDialog } from "@/components/layout/change-password-dialog";
import { ConfirmDialog } from "@/components/shared/dialogs";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Avatar } from "@/components/ui/misc";
import { invalidatePaths } from "@/hooks/use-api";
import { useInfluencerProfile } from "@/hooks/use-influencer";
import { api, errorMessage } from "@/lib/api";
import { formatCompact, formatDate } from "@/lib/format";
import type { Influencer, User } from "@/lib/types";
import { INSTAGRAM_HANDLE_REGEX, INSTAGRAM_PROFILE_REGEX, displayName } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

const optionalText = (max: number) => z.string().trim().max(max, `Max ${max} characters`);

/* ───────────── Account ───────────── */

const accountSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  email: z.union([z.literal(""), z.string().trim().pipe(z.email("Enter a valid email"))]),
  city: optionalText(80),
  state: optionalText(80),
});
type AccountValues = z.infer<typeof accountSchema>;

function AccountCard({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const form = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      fullName: user.profile?.fullName ?? "",
      email: user.email ?? "",
      city: user.profile?.city ?? "",
      state: user.profile?.state ?? "",
    },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const submit = form.handleSubmit(async (v) => {
    try {
      const { data } = await api.patch<User>("/users/me/profile", {
        fullName: v.fullName,
        email: v.email || undefined,
        city: v.city || null,
        state: v.state || null,
      });
      setUser(data);
      form.reset(v);
      toast.success("Profile saved");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });

  const uploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return toast.error("Use a JPG, PNG or WebP image");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be 5 MB or smaller");
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.upload<{ avatarUrl: string }>("/users/me/avatar", fd);
      setUser({ ...user, profile: { ...(user.profile ?? emptyProfile), avatarUrl: data.avatarUrl } });
      toast.success("Photo updated");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>Your personal details. Phone: {user.phone}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-4">
          <Avatar src={user.profile?.avatarUrl} name={displayName(user)} className="size-16 text-lg" />
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />} Change photo
          </Button>
        </div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Full name" htmlFor="p-name" error={errors.fullName?.message}>
            <Input id="p-name" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
          </Field>
          <Field label="Email" htmlFor="p-email" error={errors.email?.message} hint="Used to sign in to this dashboard.">
            <Input id="p-email" type="email" aria-invalid={!!errors.email} {...form.register("email")} />
          </Field>
          <Field label="City" htmlFor="p-city" error={errors.city?.message}>
            <Input id="p-city" {...form.register("city")} />
          </Field>
          <Field label="State" htmlFor="p-state" error={errors.state?.message}>
            <Input id="p-state" {...form.register("state")} />
          </Field>
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save account
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

const emptyProfile = { fullName: null, avatarUrl: null, dateOfBirth: null, gender: null, city: null, state: null, instagramHandle: null, upiId: null };

/* ───────────── Influencer profile ───────────── */

const creatorSchema = z.object({
  displayName: z.string().trim().min(2, "Enter a display name").max(120),
  bio: optionalText(1000),
  category: optionalText(60),
});
type CreatorValues = z.infer<typeof creatorSchema>;

function CreatorCard({ influencer }: { influencer: Influencer }) {
  const qc = useQueryClient();
  const form = useForm<CreatorValues>({
    resolver: zodResolver(creatorSchema),
    defaultValues: { displayName: influencer.displayName, bio: influencer.bio ?? "", category: influencer.category ?? "" },
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const submit = form.handleSubmit(async (v) => {
    try {
      await api.patch<Influencer>("/influencers/me", { displayName: v.displayName, bio: v.bio || null, category: v.category || null });
      await invalidatePaths(qc, ["/influencers/me"]);
      form.reset(v);
      toast.success("Creator profile saved");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Creator profile</CardTitle>
        <CardDescription>Shown to users on your campaigns.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name" htmlFor="cr-name" error={errors.displayName?.message}>
              <Input id="cr-name" aria-invalid={!!errors.displayName} {...form.register("displayName")} />
            </Field>
            <Field label="Category" htmlFor="cr-cat" error={errors.category?.message} hint="e.g. Fashion, Tech, Food">
              <Input id="cr-cat" {...form.register("category")} />
            </Field>
          </div>
          <Field label="Bio" htmlFor="cr-bio" error={errors.bio?.message}>
            <Textarea id="cr-bio" rows={3} maxLength={1000} {...form.register("bio")} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/* ───────────── Instagram (register or resubmit) ───────────── */

const socialSchema = z
  .object({
    instagramHandle: z.string().trim().regex(INSTAGRAM_HANDLE_REGEX, "Enter a valid Instagram handle"),
    instagramProfileUrl: z.string().trim().regex(INSTAGRAM_PROFILE_REGEX, "Enter your profile URL, e.g. https://www.instagram.com/yourhandle/"),
    followersCount: z.string().trim().regex(/^\d*$/, "Whole number only"),
  })
  .refine(
    (v) => {
      const handle = v.instagramHandle.replace(/^@/, "").toLowerCase();
      const m = /instagram\.com\/([A-Za-z0-9._]+)/i.exec(v.instagramProfileUrl);
      return !m || m[1].toLowerCase() === handle;
    },
    { path: ["instagramProfileUrl"], message: "The URL doesn't match the handle" },
  );
type SocialValues = z.infer<typeof socialSchema>;

function socialPayload(v: SocialValues) {
  return {
    instagramHandle: v.instagramHandle.replace(/^@/, ""),
    instagramProfileUrl: v.instagramProfileUrl,
    followersCount: v.followersCount ? Number(v.followersCount) : undefined,
  };
}

function InstagramCard({ influencer }: { influencer: Influencer }) {
  const qc = useQueryClient();
  const primary = influencer.socialAccounts?.find((s) => s.isPrimary) ?? influencer.socialAccounts?.[0];
  const form = useForm<SocialValues>({
    resolver: zodResolver(socialSchema),
    defaultValues: {
      instagramHandle: primary?.handle ?? "",
      instagramProfileUrl: primary?.profileUrl ?? "",
      followersCount: primary?.followersCount != null ? String(primary.followersCount) : "",
    },
  });
  const { errors, isDirty } = form.formState;
  const [pending, setPending] = React.useState<SocialValues | null>(null);

  return (
    <Card id="instagram">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="size-4" /> Instagram account
        </CardTitle>
        <CardDescription>Changing your account re-submits it for verification.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {primary && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
            <a href={primary.profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              @{primary.handle.replace(/^@/, "")} <ExternalLink className="size-3" />
            </a>
            {primary.followersCount != null && <span className="text-muted-foreground">{formatCompact(primary.followersCount)} followers</span>}
            <StatusBadge status={influencer.verificationStatus} />
            {influencer.verifiedAt && <span className="text-xs text-muted-foreground">verified {formatDate(influencer.verifiedAt)}</span>}
          </div>
        )}
        <form onSubmit={form.handleSubmit((v) => setPending(v))} className="grid gap-4 sm:grid-cols-3" noValidate>
          <Field label="Handle" htmlFor="ig-handle" error={errors.instagramHandle?.message}>
            <Input id="ig-handle" placeholder="@yourhandle" aria-invalid={!!errors.instagramHandle} {...form.register("instagramHandle")} />
          </Field>
          <Field label="Profile URL" htmlFor="ig-url" error={errors.instagramProfileUrl?.message} className="sm:col-span-2">
            <Input id="ig-url" type="url" placeholder="https://www.instagram.com/yourhandle/" aria-invalid={!!errors.instagramProfileUrl} {...form.register("instagramProfileUrl")} />
          </Field>
          <Field label="Followers (approx.)" htmlFor="ig-followers" error={errors.followersCount?.message}>
            <Input id="ig-followers" inputMode="numeric" {...form.register("followersCount")} />
          </Field>
          <div className="flex items-end justify-end sm:col-span-2">
            <Button type="submit" disabled={!isDirty && influencer.verificationStatus !== "REJECTED"}>
              Save &amp; resubmit for verification
            </Button>
          </div>
        </form>
      </CardContent>
      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title="Resubmit for verification?"
        description="Your verification status will change to Pending until an admin reviews the new account. Existing campaigns are not affected."
        confirmLabel="Resubmit"
        onConfirm={async () => {
          if (!pending) return;
          try {
            await api.put<Influencer>("/influencers/me/social", socialPayload(pending));
            await invalidatePaths(qc, ["/influencers/me"]);
            form.reset(pending);
            toast.success("Submitted for verification");
          } catch (e) {
            toast.error(errorMessage(e));
            throw e;
          }
        }}
      />
    </Card>
  );
}

const registerSchema = creatorSchema.and(socialSchema);
type RegisterValues = z.infer<typeof registerSchema>;

function RegisterCard() {
  const qc = useQueryClient();
  const { refreshUser } = useAuth();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: "", bio: "", category: "", instagramHandle: "", instagramProfileUrl: "", followersCount: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async (v) => {
    try {
      await api.post<Influencer>("/influencers/register", {
        displayName: v.displayName,
        bio: v.bio || undefined,
        category: v.category || undefined,
        ...socialPayload(v),
      });
      await Promise.all([invalidatePaths(qc, ["/influencers/me"]), refreshUser()]);
      toast.success("Profile submitted for verification");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Set up your creator profile</CardTitle>
        <CardDescription>We verify that the Instagram account belongs to you before you can launch campaigns.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Display name" htmlFor="r-name" error={errors.displayName?.message}>
            <Input id="r-name" aria-invalid={!!errors.displayName} {...form.register("displayName")} />
          </Field>
          <Field label="Category (optional)" htmlFor="r-cat" error={errors.category?.message}>
            <Input id="r-cat" {...form.register("category")} />
          </Field>
          <Field label="Bio (optional)" htmlFor="r-bio" error={errors.bio?.message} className="sm:col-span-2">
            <Textarea id="r-bio" rows={3} {...form.register("bio")} />
          </Field>
          <Field label="Instagram handle" htmlFor="r-handle" error={errors.instagramHandle?.message}>
            <Input id="r-handle" placeholder="@yourhandle" aria-invalid={!!errors.instagramHandle} {...form.register("instagramHandle")} />
          </Field>
          <Field label="Followers (approx., optional)" htmlFor="r-followers" error={errors.followersCount?.message}>
            <Input id="r-followers" inputMode="numeric" {...form.register("followersCount")} />
          </Field>
          <Field label="Instagram profile URL" htmlFor="r-url" error={errors.instagramProfileUrl?.message} className="sm:col-span-2">
            <Input id="r-url" type="url" placeholder="https://www.instagram.com/yourhandle/" aria-invalid={!!errors.instagramProfileUrl} {...form.register("instagramProfileUrl")} />
          </Field>
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" loading={isSubmitting}>
              Submit for verification
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function InfluencerProfilePage() {
  const { user } = useAuth();
  const profile = useInfluencerProfile();
  const [pwOpen, setPwOpen] = React.useState(false);

  if (profile.isLoading || !user) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Manage your account, creator profile and Instagram verification." />
      {profile.error ? (
        <Card>
          <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
        </Card>
      ) : (
        <VerificationBanner influencer={profile.data} showVerified />
      )}
      <AccountCard user={user} />
      {profile.data ? (
        <>
          <CreatorCard key={`c-${profile.data.id}`} influencer={profile.data} />
          <InstagramCard key={`i-${profile.data.id}-${profile.data.verificationStatus}`} influencer={profile.data} />
        </>
      ) : (
        !profile.error && <RegisterCard />
      )}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="space-y-1">
            <CardTitle>Security</CardTitle>
            <CardDescription>Change the password you use to sign in to this dashboard.</CardDescription>
          </div>
          <Button variant="outline" onClick={() => setPwOpen(true)}>
            <KeyRound /> Change password
          </Button>
        </CardHeader>
      </Card>
      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </div>
  );
}
