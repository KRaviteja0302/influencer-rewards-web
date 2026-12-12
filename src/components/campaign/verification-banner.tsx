"use client";

import Link from "next/link";
import { BadgeCheck, Clock, CircleX, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Influencer } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Explains the account's verification state and what to do next. Renders nothing when verified (unless `showVerified`). */
export function VerificationBanner({ influencer, showVerified, className }: { influencer: Influencer | null | undefined; showVerified?: boolean; className?: string }) {
  if (influencer === undefined) return null;

  if (influencer === null) {
    return (
      <div role="status" className={cn("flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center", className)}>
        <UserPlus className="size-5 shrink-0 text-primary" />
        <div className="flex-1">
          <p className="font-medium">Complete your influencer profile</p>
          <p className="text-sm text-muted-foreground">Add your Instagram account so our team can verify you. You can create campaigns once verified.</p>
        </div>
        <Button asChild size="sm">
          <Link href="/influencer/profile">Set up profile</Link>
        </Button>
      </div>
    );
  }

  if (influencer.verificationStatus === "PENDING") {
    return (
      <div role="status" className={cn("flex gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4", className)}>
        <Clock className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-warning" />
        <div>
          <p className="font-medium">Verification in progress</p>
          <p className="text-sm text-muted-foreground">
            Our team is reviewing your Instagram account. You&apos;ll be notified once it&apos;s approved — usually within 1–2 business days. Campaign creation unlocks after verification.
          </p>
        </div>
      </div>
    );
  }

  if (influencer.verificationStatus === "REJECTED") {
    return (
      <div role="alert" className={cn("flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center", className)}>
        <CircleX className="size-5 shrink-0 text-destructive" />
        <div className="flex-1">
          <p className="font-medium text-destructive">Verification was not approved</p>
          <p className="text-sm text-muted-foreground">
            {influencer.rejectionReason ? <>Reason: {influencer.rejectionReason}</> : "Please review your Instagram details."} Update your Instagram account to resubmit.
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href="/influencer/profile#instagram">Update &amp; resubmit</Link>
        </Button>
      </div>
    );
  }

  if (showVerified) {
    return (
      <div className={cn("flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-sm", className)}>
        <BadgeCheck className="size-4 text-success" /> Your account is verified.
      </div>
    );
  }
  return null;
}
