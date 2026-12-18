import { AtSign, Clapperboard, Play, Star, ThumbsUp } from "lucide-react";
import type * as React from "react";
import { PLATFORM_LABELS, type CampaignPlatform } from "@/lib/campaign-platform";

const ICONS: Record<CampaignPlatform, React.ComponentType<{ className?: string }>> = {
  INSTAGRAM: Clapperboard,
  YOUTUBE: Play,
  FACEBOOK: ThumbsUp,
  GOOGLE_REVIEW: Star,
  X: AtSign,
};

/** Platform icon followed by its name, or by the "Open …" wording for links. */
export function PlatformLabel({ platform = "INSTAGRAM", open = false }: { platform?: CampaignPlatform; open?: boolean }) {
  const Icon = ICONS[platform];
  const { label, open: openLabel } = PLATFORM_LABELS[platform];
  return (
    <>
      <Icon className="size-3.5" /> {open ? openLabel : label}
    </>
  );
}
