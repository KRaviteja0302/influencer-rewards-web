import type { Metadata } from "next";
import { Suspense } from "react";
import { FullScreenLoader } from "@/components/shared/states";
import { PublicCampaign } from "./public-campaign";

export const metadata: Metadata = {
  title: "Campaign",
  description: "Open the campaign link and take part.",
  robots: { index: false, follow: false },
};

export default function PublicCampaignPage() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <PublicCampaign />
    </Suspense>
  );
}
