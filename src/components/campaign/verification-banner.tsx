"use client";

import Link from "next/link";
import { CircleX, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Influencer } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Asks for the influencer's name if there is no profile yet, or says that an admin blocked the account. */
export function VerificationBanner({ influencer, className }: { influencer: Influencer | null | undefined; className?: string }) {
  if (influencer === null) {
    return (
      <div role="status" className={cn("flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center", className)}>
        <UserPlus className="size-5 shrink-0 text-primary" />
        <div className="flex-1">
          <p className="font-medium">Add your name to start</p>
          <p className="text-sm text-muted-foreground">Then you can create campaigns at once.</p>
        </div>
        <Button asChild size="sm">
          <Link href="/influencer/profile">Add name</Link>
        </Button>
      </div>
    );
  }

  if (influencer?.verificationStatus === "REJECTED") {
    return (
      <div role="alert" className={cn("flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4", className)}>
        <CircleX className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div>
          <p className="font-medium text-destructive">Your influencer account is blocked</p>
          <p className="text-sm text-muted-foreground">
            {influencer.rejectionReason && <>Reason: {influencer.rejectionReason}. </>}You cannot create campaigns. If you think this is a mistake, contact support.
          </p>
        </div>
      </div>
    );
  }
  return null;
}
