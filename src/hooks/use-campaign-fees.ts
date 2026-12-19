"use client";

import { useApiQuery } from "@/hooks/use-api";
import { setCustomApps } from "@/lib/campaign-platform";
import type { CampaignFees } from "@/lib/types";

/**
 * Prices, on/off switches and the apps the admin added. Also registers the added apps,
 * so links from them are recognised in the campaign form.
 */
export function useCampaignFees() {
  const query = useApiQuery<CampaignFees>("/campaigns/fees", undefined, { refetchInterval: false });
  const fees = query.data?.data;
  if (fees) setCustomApps(fees.custom);
  return { ...query, fees };
}
