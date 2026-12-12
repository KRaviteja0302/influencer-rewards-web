import { Check } from "lucide-react";
import { formatINR, toPaise } from "@/lib/format";
import type { Package, PackageTheme } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Same colours as the cards in the mobile app (mobile/lib/features/packages/presentation/widgets/package_card.dart). */
export const PACKAGE_THEMES: Record<PackageTheme, { label: string; gradient: string }> = {
  VIOLET: { label: "Violet", gradient: "linear-gradient(135deg, #3B23A6, #6C4DFF 55%, #C04BFF)" },
  SUNSET: { label: "Sunset", gradient: "linear-gradient(135deg, #C2410C, #E11D48)" },
  OCEAN: { label: "Ocean", gradient: "linear-gradient(135deg, #1E3A8A, #0E7490)" },
  EMERALD: { label: "Emerald", gradient: "linear-gradient(135deg, #065F46, #0F766E)" },
  NIGHT: { label: "Night", gradient: "linear-gradient(135deg, #0F172A, #3B2A6B)" },
  GOLD: { label: "Gold", gradient: "linear-gradient(135deg, #713F12, #A16207)" },
};

export type PackageCardData = Pick<Package, "name" | "tagline" | "pricePaise" | "durationDays" | "maxLiveCampaigns" | "features" | "badge" | "theme">;

/** Same wording as the server, which puts this line first on the cards in the app. */
export const liveCampaignsLabel = (max: number | null) => (max === null ? "Unlimited live campaigns" : `${max} live ${max === 1 ? "campaign" : "campaigns"}`);

export function PackageCard({ pkg, className }: { pkg: PackageCardData; className?: string }) {
  const price = toPaise(pkg.pricePaise);
  return (
    <div
      className={cn("flex min-h-72 flex-col rounded-2xl p-5 text-white shadow-md", className)}
      style={{ background: PACKAGE_THEMES[pkg.theme]?.gradient ?? PACKAGE_THEMES.VIOLET.gradient }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 break-words text-lg font-semibold">{pkg.name || "Package name"}</p>
        {pkg.badge && <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-900">{pkg.badge}</span>}
      </div>
      {pkg.tagline && <p className="mt-1 break-words text-sm text-white/85">{pkg.tagline}</p>}
      <p className="mt-4 text-3xl font-bold tabular-nums">
        {price === 0 ? "Free" : formatINR(price, { whole: price % 100 === 0 })}
        <span className="ml-1.5 text-sm font-normal text-white/85">
          / {pkg.durationDays} {pkg.durationDays === 1 ? "day" : "days"}
        </span>
      </p>
      <ul className="mt-4 space-y-2 text-sm">
        {[liveCampaignsLabel(pkg.maxLiveCampaigns), ...pkg.features].map((f, i) => (
          <li key={i} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0 break-words">{f}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
