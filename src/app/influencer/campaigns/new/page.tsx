"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CampaignForm } from "@/components/campaign/campaign-form";
import { VerificationBanner } from "@/components/campaign/verification-banner";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { invalidatePaths } from "@/hooks/use-api";
import { useInfluencerProfile } from "@/hooks/use-influencer";
import { api } from "@/lib/api";
import type { Campaign } from "@/lib/types";

export default function NewCampaignPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const profile = useInfluencerProfile();

  if (profile.isLoading) return <PageSkeleton />;
  const verified = profile.data?.verificationStatus === "VERIFIED";

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        backHref="/influencer/campaigns"
        backLabel="Campaigns"
        title="New campaign"
        description="Submitted campaigns are reviewed by our team before going live."
      />
      {!verified ? (
        <VerificationBanner influencer={profile.data} />
      ) : (
        <CampaignForm
          submitLabel="Submit for approval"
          onCancel={() => router.push("/influencer/campaigns")}
          onSubmit={async (payload) => {
            const { data } = await api.post<Campaign>("/campaigns", payload);
            await invalidatePaths(qc, ["/campaigns/mine", "/influencers/me/dashboard"]);
            toast.success("Campaign submitted for approval");
            router.push(`/influencer/campaigns/${data.id}`);
          }}
        />
      )}
    </div>
  );
}
