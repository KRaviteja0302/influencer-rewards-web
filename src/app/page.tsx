"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FullScreenLoader } from "@/components/shared/states";
import { homePathForRole, useAuth } from "@/providers/auth-provider";

export default function Home() {
  const { user, status } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (status === "loading") return;
    const home = user ? homePathForRole(user.role) : null;
    router.replace(home ?? (user ? "/login?reason=mobile-only" : "/login"));
  }, [status, user, router]);

  return <FullScreenLoader />;
}
