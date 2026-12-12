"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { RoleGuard } from "@/components/layout/guards";
import { INFLUENCER_NAV } from "@/components/layout/nav-config";
import { FullScreenLoader, PageSkeleton } from "@/components/shared/states";

export default function InfluencerLayout({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<FullScreenLoader />}>
      <RoleGuard role="INFLUENCER">
        <AppShell nav={INFLUENCER_NAV} area="Creator studio">
          <React.Suspense fallback={<PageSkeleton />}>{children}</React.Suspense>
        </AppShell>
      </RoleGuard>
    </React.Suspense>
  );
}
