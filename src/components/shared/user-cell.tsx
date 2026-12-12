import { Avatar } from "@/components/ui/misc";
import type { UserSummary } from "@/lib/types";

export function userLabel(u: UserSummary | null | undefined): string {
  if (!u) return "Unknown user";
  return u.profile?.fullName || u.email || u.phone || "Unknown user";
}

export function UserCell({ user, subtitle }: { user: UserSummary | null | undefined; subtitle?: string | null }) {
  if (!user) return <span className="text-muted-foreground">—</span>;
  const name = userLabel(user);
  const sub = subtitle ?? (name === user.phone ? user.email : user.phone);
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar src={user.profile?.avatarUrl} name={name} />
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        {sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}
