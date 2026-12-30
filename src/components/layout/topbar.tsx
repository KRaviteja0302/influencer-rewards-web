"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bell, CheckCheck, KeyRound, LogOut, Monitor, Moon, Search, Sun, User as UserIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input, NativeSelect } from "@/components/ui/input";
import { Avatar } from "@/components/ui/misc";
import { invalidatePaths, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import type { AppNotification } from "@/lib/types";
import { cn, displayName } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { ChangePasswordDialog } from "./change-password-dialog";
import { ADMIN_SEARCH_SCOPES } from "./nav-config";

function GlobalSearch() {
  const router = useRouter();
  const { user, hasPermission } = useAuth();
  const scopes =
    user?.role === "ADMIN"
      ? ADMIN_SEARCH_SCOPES.filter((s) => hasPermission(s.permission))
      : [{ href: "/influencer/campaigns", label: "Campaigns" }];
  const [scope, setScope] = React.useState(scopes[0]?.href ?? "");
  const [q, setQ] = React.useState("");

  if (!scopes.length) return <div className="flex-1" />;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = scopes.find((s) => s.href === scope) ?? scopes[0];
    router.push(`${target.href}?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <form onSubmit={submit} role="search" className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-md">
      {scopes.length > 1 && (
        <NativeSelect aria-label="Search in" value={scope} onChange={(e) => setScope(e.target.value)} className="hidden h-9 w-32 sm:block">
          {scopes.map((s) => (
            <option key={s.href} value={s.href}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      )}
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${(scopes.find((s) => s.href === scope) ?? scopes[0]).label.toLowerCase()}…`}
          aria-label="Search"
          className="pl-8"
        />
      </div>
    </form>
  );
}

function ThemeToggle() {
  const { setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme">
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuItem onSelect={() => setTheme("light")}>
          <Sun /> Light
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme("dark")}>
          <Moon /> Dark
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme("system")}>
          <Monitor /> System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A support message opens its page in the admin panel. */
const isSupportMessage = (n: AppNotification) => !!n.data && typeof n.data === "object" && "ticketId" in n.data;
/** A Forgot PIN request opens its page too. */
const isPinRequest = (n: AppNotification) => !!n.data && typeof n.data === "object" && "pinRequestId" in n.data;
/** A message from the website Contact form opens the enquiries page. */
const isEnquiry = (n: AppNotification) => !!n.data && typeof n.data === "object" && "enquiryId" in n.data;

function NotificationsMenu() {
  const qc = useQueryClient();
  const router = useRouter();
  const { user } = useAuth();
  const { data, isLoading } = useApiQuery<AppNotification[]>("/notifications", { page: 1, limit: 8 }, { refetchInterval: 60_000 });
  const items = data?.data ?? [];
  const unread = Number(data?.meta?.unreadCount ?? items.filter((n) => !n.readAt).length);

  const markRead = async (n: AppNotification) => {
    if (n.readAt) return;
    try {
      await api.post(`/notifications/${n.id}/read`);
      await invalidatePaths(qc, ["/notifications"]);
    } catch {
      /* non-critical */
    }
  };
  const open = (n: AppNotification) => {
    void markRead(n);
    if (user?.role === "ADMIN" && isSupportMessage(n)) router.push("/admin/support");
    if (user?.role === "ADMIN" && isPinRequest(n)) router.push("/admin/pin-requests");
    if (user?.role === "ADMIN" && isEnquiry(n)) router.push("/admin/website/enquiries");
  };
  const markAll = async () => {
    try {
      await api.post("/notifications/read-all");
      await invalidatePaths(qc, ["/notifications"]);
    } catch {
      /* non-critical */
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"} className="relative">
          <Bell />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button type="button" onClick={markAll} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              <CheckCheck className="size-3.5" /> Mark all read
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto p-1">
          {isLoading ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
          ) : (
            items.map((n) => (
              <DropdownMenuItem key={n.id} onSelect={() => open(n)} className="flex-col items-start gap-0.5 py-2">
                <span className="flex w-full items-center gap-2">
                  {!n.readAt && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                  <span className={cn("truncate text-sm", !n.readAt && "font-semibold")}>{n.title}</span>
                </span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>
                <span className="text-[11px] text-muted-foreground">{formatRelative(n.createdAt)}</span>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [pwOpen, setPwOpen] = React.useState(false);
  if (!user) return null;
  const name = displayName(user);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 rounded-full p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Open profile menu"
          >
            <Avatar src={user.profile?.avatarUrl} name={name} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="space-y-0.5">
            <p className="truncate">{name}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">{user.email ?? user.phone}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {user.role === "INFLUENCER" && (
            <DropdownMenuItem onSelect={() => router.push("/influencer/profile")}>
              <UserIcon /> Profile
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setPwOpen(true)}>
            <KeyRound /> Change password
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={async () => {
              await logout();
              router.replace("/login");
            }}
          >
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </>
  );
}

export function Topbar({ leading }: { leading?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6">
      {leading}
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <NotificationsMenu />
        <UserMenu />
      </div>
    </header>
  );
}
