"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { CampaignForm, campaignToFormValues } from "@/components/campaign/campaign-form";
import { RejectionNotice } from "@/components/campaign/campaign-parts";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { invalidatePaths, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import type { Campaign } from "@/lib/types";
import { useCampaignFees } from "@/hooks/use-campaign-fees";

const EDITABLE: Campaign["status"][] = ["DRAFT", "PENDING_APPROVAL", "REJECTED"];

export default function EditCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useApiQuery<Campaign>(`/campaigns/${id}`, undefined, { refetchInterval: false });
  // Loads the apps the admin added, so their links are recognised in the form.
  const appsQuery = useCampaignFees();
  const c = data?.data;

  if ((isLoading && !c) || appsQuery.isLoading) return <PageSkeleton />;
  if (error && !c)
    return (
      <Card>
        <ErrorState error={error} onRetry={() => refetch()} />
      </Card>
    );
  if (!c) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        backHref={`/influencer/campaigns/${c.id}`}
        backLabel={c.title}
        title="Edit campaign"
        description={c.status === "REJECTED" ? "Saving resubmits the campaign for approval." : "Changes are reviewed before the campaign goes live."}
      />
      {!EDITABLE.includes(c.status) ? (
        <Card>
          <EmptyState
            icon={Lock}
            title="This campaign can no longer be edited"
            description="Only draft, pending or rejected campaigns can be edited. You can still pause, resume or cancel it."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={`/influencer/campaigns/${c.id}`}>Back to campaign</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {c.status === "REJECTED" && <RejectionNotice reason={c.rejectionReason ?? "No reason given."} title="Rejection reason" />}
          <CampaignForm
            initial={campaignToFormValues(c)}
            fixedTarget={c.target}
            submitLabel={c.status === "REJECTED" ? "Save & resubmit" : "Save changes"}
            onCancel={() => router.push(`/influencer/campaigns/${c.id}`)}
            onSubmit={async (payload) => {
              await api.patch<Campaign>(`/campaigns/${c.id}`, payload);
              await invalidatePaths(qc, [`/campaigns/${c.id}`, "/campaigns/mine", "/influencers/me/dashboard"]);
              toast.success(c.status === "REJECTED" ? "Campaign resubmitted for approval" : "Campaign updated");
              router.push(`/influencer/campaigns/${c.id}`);
            }}
          />
        </div>
      )}
    </div>
  );
}
