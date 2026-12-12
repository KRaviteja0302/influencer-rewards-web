import { Clapperboard, Megaphone, Play, Star, ThumbsUp } from "lucide-react";
import type * as React from "react";
import type { Banner, BannerPlatform } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Same colours as the banners in the mobile app (mobile/lib/features/packages/presentation/widgets/banner_carousel.dart). */
export const BANNER_PLATFORMS: Record<BannerPlatform, { label: string; gradient: string; icon: React.ComponentType<{ className?: string }> }> = {
  GOOGLE_REVIEW: { label: "Google Review", gradient: "linear-gradient(135deg, #1A56C4, #188038)", icon: Star },
  YOUTUBE: { label: "YouTube", gradient: "linear-gradient(135deg, #7F1D1D, #DC2626)", icon: Play },
  FACEBOOK: { label: "Facebook", gradient: "linear-gradient(135deg, #0B3D91, #1769E0)", icon: ThumbsUp },
  INSTAGRAM_REELS: { label: "Instagram Reels", gradient: "linear-gradient(135deg, #5B2BB5, #C2266B 60%, #C2410C)", icon: Clapperboard },
  GENERAL: { label: "Other", gradient: "linear-gradient(135deg, #3B23A6, #6C4DFF)", icon: Megaphone },
};

export type BannerCardData = Pick<Banner, "platform" | "title" | "subtitle" | "imageUrl">;

export function BannerCard({ banner, className }: { banner: BannerCardData; className?: string }) {
  const p = BANNER_PLATFORMS[banner.platform] ?? BANNER_PLATFORMS.GENERAL;
  const Icon = p.icon;
  return (
    <div className={cn("relative h-40 overflow-hidden rounded-2xl text-white shadow-md", className)} style={{ background: p.gradient }}>
      {banner.imageUrl && (
        <>
          {/* Image sits over the colour, so a broken link still shows a normal banner. */}
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(banner.imageUrl)})` }} />
          <div className="absolute inset-0 bg-black/50" />
        </>
      )}
      <div className="relative flex h-full flex-col justify-between p-5">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium">
          <Icon className="size-4" /> {p.label}
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 text-lg font-semibold leading-tight">{banner.title || "Banner title"}</p>
          {banner.subtitle && <p className="mt-1 line-clamp-1 text-sm text-white/90">{banner.subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
