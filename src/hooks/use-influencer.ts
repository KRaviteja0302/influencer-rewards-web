"use client";

import { useQuery } from "@tanstack/react-query";
import { api, isApiError } from "@/lib/api";
import type { Influencer } from "@/lib/types";

/** The signed-in influencer's profile; `null` when the account has not registered as an influencer yet. */
export function useInfluencerProfile() {
  return useQuery<Influencer | null>({
    queryKey: ["/influencers/me", {}],
    queryFn: async ({ signal }) => {
      try {
        const { data } = await api.get<Influencer>("/influencers/me", undefined, signal);
        return data ?? null;
      } catch (e) {
        if (isApiError(e) && e.status === 404) return null;
        throw e;
      }
    },
  });
}
