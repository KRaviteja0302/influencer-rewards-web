"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, FullScreenLoader, PageSkeleton } from "@/components/shared/states";
import type { AdminPermission, Role } from "@/lib/types";
import { homePathForRole, useAuth } from "@/providers/auth-provider";

/** Client-side guard: requires an authenticated user with the given role. */
export function RoleGuard({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (status === "authenticated" && user && user.role !== role) {
      const home = homePathForRole(user.role);
      router.replace(home ?? "/login?reason=mobile-only");
    }
  }, [status, user, role, router, pathname]);

  if (status !== "authenticated" || !user || user.role !== role) {
    return <FullScreenLoader label={status === "loading" ? "Checking your session…" : "Redirecting…"} />;
  }
  return <>{children}</>;
}

/** Page-level permission check for admin pages (the API enforces it too). */
export function RequirePermission({ permission, children }: { permission: AdminPermission; children: React.ReactNode }) {
  const { hasPermission, status } = useAuth();
  if (status === "loading") return <PageSkeleton />;
  if (!hasPermission(permission)) {
    return (
      <EmptyState
        icon={Lock}
        title="You don't have access to this section"
        description={`This page requires the ${permission.replace(/_/g, " ").toLowerCase()} permission. Ask a super admin to grant it.`}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin">Go to dashboard</Link>
          </Button>
        }
        className="py-24"
      />
    );
  }
  return <>{children}</>;
}
