"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CampaignForm } from "@/components/campaign/campaign-form";
import { VerificationBanner } from "@/components/campaign/verification-banner";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, PageSkeleton } from "@/components/shared/states";
import { liveCampaignsLabel } from "@/components/admin/package-card";
import { Card } from "@/components/ui/card";
import { Package as PackageIcon } from "lucide-react";
import { invalidatePaths, useApiQuery } from "@/hooks/use-api";
import { useInfluencerProfile } from "@/hooks/use-influencer";
import { api } from "@/lib/api";
import type { Campaign, MyPackage } from "@/lib/types";

export default function NewCampaignPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const profile = useInfluencerProfile();

  const mine = useApiQuery<MyPackage>("/packages/me");
  const usage = mine.data?.data.campaigns;

  if (profile.isLoading || mine.isLoading) return <PageSkeleton />;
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
      ) : usage && !usage.canCreate ? (
        <Card>
          <EmptyState
            icon={PackageIcon}
            title={usage.packageName ? "No place for a new campaign" : "Choose a package first"}
            description={
              usage.packageName
                ? `Your ${usage.packageName} package allows ${liveCampaignsLabel(usage.max)} at one time. Cancel one, wait until it ends, or choose a bigger package in the mobile app.`
                : "Open Packages in the mobile app and choose one. You can create campaigns when it is active."
            }
          />
        </Card>
      ) : (
        <CampaignForm
          submitLabel="Submit for approval"
          onCancel={() => router.push("/influencer/campaigns")}
          onSubmit={async (payload) => {
            const { data } = await api.post<Campaign>("/campaigns", payload);
            await invalidatePaths(qc, ["/campaigns/mine", "/influencers/me/dashboard", "/packages/me"]);
            toast.success("Campaign submitted for approval");
            router.push(`/influencer/campaigns/${data.id}`);
          }}
        />
      )}
    </div>
  );
}
