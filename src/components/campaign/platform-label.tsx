import { AtSign, Clapperboard, Link2, Play, Star, ThumbsUp } from "lucide-react";
import type * as React from "react";
import { isBuiltin, platformLabel, type BuiltinPlatform, type CampaignPlatform } from "@/lib/campaign-platform";

const ICONS: Record<BuiltinPlatform, React.ComponentType<{ className?: string }>> = {
  INSTAGRAM: Clapperboard,
  YOUTUBE: Play,
  FACEBOOK: ThumbsUp,
  GOOGLE_REVIEW: Star,
  X: AtSign,
};

/** Platform icon followed by its name, or by the "Open …" wording for links. */
export function PlatformLabel({ platform = "INSTAGRAM", name, open = false }: { platform?: CampaignPlatform; name?: string | null; open?: boolean }) {
  const Icon = isBuiltin(platform) ? ICONS[platform] : Link2;
  const { label, open: openLabel } = platformLabel(platform, name);
  return (
    <>
      <Icon className="size-3.5" /> {open ? openLabel : label}
    </>
  );
}
