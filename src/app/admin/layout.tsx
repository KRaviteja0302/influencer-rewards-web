"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { RoleGuard } from "@/components/layout/guards";
import { ADMIN_NAV } from "@/components/layout/nav-config";
import { FullScreenLoader, PageSkeleton } from "@/components/shared/states";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<FullScreenLoader />}>
      <RoleGuard role="ADMIN">
        <AppShell nav={ADMIN_NAV} area="Admin console">
          <React.Suspense fallback={<PageSkeleton />}>{children}</React.Suspense>
        </AppShell>
      </RoleGuard>
    </React.Suspense>
  );
}
