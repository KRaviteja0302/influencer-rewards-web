"use client";

import { useApiQuery } from "@/hooks/use-api";
import type { SupportContact } from "@/lib/types";

/** "by Your Company" next to the app name, once the admin has saved the business details. */
export function BusinessName() {
  const { data } = useApiQuery<SupportContact>("/support/contact", undefined, {
    refetchInterval: false,
  });
  const name = data?.data.businessName;
  return name ? (
    <span className="min-w-0 truncate text-sm text-white/75">by {name}</span>
  ) : null;
}
