"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Wallet } from "lucide-react";
import { CampaignForm } from "@/components/campaign/campaign-form";
import { VerificationBanner } from "@/components/campaign/verification-banner";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/states";
import { invalidatePaths, useApiQuery } from "@/hooks/use-api";
import { useInfluencerProfile } from "@/hooks/use-influencer";
import { api } from "@/lib/api";
import { ALL_PLATFORMS, detectPlatform, platformFeeOn, platformLabel } from "@/lib/campaign-platform";
import { useCampaignFees } from "@/hooks/use-campaign-fees";
import { formatINR } from "@/lib/format";
import type { Campaign, CampaignFees } from "@/lib/types";

/** "Instagram 50 likes ₹20" for count tasks, otherwise "Facebook ₹100". */
function priceText(fees: CampaignFees, p: string): string {
  const label = platformLabel(p).label;
  const tasks = (fees.countTasks ?? []).filter((t) => t.platform === p && t.options?.length);
  if (tasks.length === 1) {
    const o = tasks[0]!.options[0]!;
    return `${label} ${o.count} ${tasks[0]!.unit} ${formatINR(o.pricePaise, { whole: true })}`;
  }
  if (tasks.length > 1) return `${label} from ${formatINR(Math.min(...tasks.map((t) => t.options[0]!.pricePaise)), { whole: true })}`;
  return `${label} ${formatINR(fees.feesPaise[p] ?? 0, { whole: true })}`;
}

/** "Price ₹100 + platform fee ₹10 = ₹110", and a warning when the wallet has less. */
function Total({ fees, price }: { fees: CampaignFees; price: number }) {
  const fee = platformFeeOn(price, fees.platformFee);
  const short = price + fee > (fees.availablePaise ?? 0);
  return (
    <span className={short ? "font-medium text-destructive" : undefined}>
      {price <= 0 ? "Free" : fee > 0 ? `Price ${formatINR(price)} + platform fee ${formatINR(fee)} = ${formatINR(price + fee)}` : `Price ${formatINR(price)}`}
      {short ? " — not enough money in your wallet. Add money in the mobile app first." : ""}
    </span>
  );
}

/** Price per link and wallet money: the price is taken from the wallet when the campaign is sent. */
function PriceBox({ fees }: { fees: CampaignFees }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border bg-muted/40 p-4 text-sm">
      <span className="flex items-center gap-2 font-medium">
        <Wallet className="size-4" /> Wallet: {formatINR(fees.availablePaise ?? 0)}
      </span>
      <span className="text-muted-foreground">
        Price per link: {[...ALL_PLATFORMS, ...(fees.custom ?? []).map((c) => c.key)].filter((p) => fees.enabled?.[p] !== false).map((p) => priceText(fees, p)).join(" · ")}
      </span>
      <span className="text-muted-foreground">Add money in the mobile app (Wallet → Add money).</span>
    </div>
  );
}

export default function NewCampaignPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const profile = useInfluencerProfile();
  const { fees, ...feesQuery } = useCampaignFees();

  if (profile.isLoading || feesQuery.isLoading) return <PageSkeleton />;
  const verified = profile.data?.verificationStatus === "VERIFIED";

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        backHref="/influencer/campaigns"
        backLabel="Campaigns"
        title="New campaign"
        description="The price for your link is taken from your wallet when you send it."
      />
      {!verified ? (
        <VerificationBanner influencer={profile.data} />
      ) : (
        <>
          {fees && <PriceBox fees={fees} />}
          <CampaignForm
            submitLabel="Pay and send"
            countTasks={fees?.countTasks}
            onCancel={() => router.push("/influencer/campaigns")}
            linkNote={(p) => {
              if (!fees) return null;
              if (fees.enabled?.[p] === false) {
                return <span className="font-medium text-destructive">{platformLabel(p).label} campaigns are turned off right now. Please use another app.</span>;
              }
              // Count-based apps show their price in the "How many" box.
              if (fees.countTasks?.some((t) => t.platform === p)) return null;
              return <Total fees={fees} price={fees.feesPaise[p] ?? 0} />;
            }}
            priceNote={(price) => fees && <Total fees={fees} price={price} />}
            onSubmit={async (payload) => {
              const platform = detectPlatform(payload.reelUrl);
              const { target } = payload;
              const price = target
                ? fees?.countTasks?.find((t) => t.task === target.task)?.options.find((o) => o.count === target.count)?.pricePaise
                : platform && fees?.feesPaise[platform];
              // The server refuses if this is not today's total, so nobody pays an amount they did not see.
              const expectedTotalPaise = typeof price === "number" ? price + platformFeeOn(price, fees?.platformFee) : undefined;
              const { data } = await api.post<Campaign>("/campaigns", { ...payload, expectedTotalPaise }).catch(async (e) => {
                await invalidatePaths(qc, ["/campaigns/fees"]);
                throw e;
              });
              await invalidatePaths(qc, ["/campaigns/mine", "/influencers/me/dashboard", "/campaigns/fees", "/wallet"]);
              toast.success(data.feePaise ? `Sent. ${formatINR(data.feePaise)} taken from your wallet.` : "Campaign sent");
              router.push(`/influencer/campaigns/${data.id}`);
            }}
          />
        </>
      )}
    </div>
  );
}
