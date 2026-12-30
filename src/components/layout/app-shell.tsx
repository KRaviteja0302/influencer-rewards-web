"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { NavGroup } from "./nav-config";
import { Topbar } from "./topbar";

const COLLAPSE_KEY = "ip.sidebar.collapsed";
const collapseListeners = new Set<() => void>();

function useSidebarCollapsed(): [boolean, (v: boolean) => void] {
  const value = React.useSyncExternalStore(
    (cb) => {
      collapseListeners.add(cb);
      return () => collapseListeners.delete(cb);
    },
    () => window.localStorage.getItem(COLLAPSE_KEY) === "1",
    () => false,
  );
  const set = React.useCallback((v: boolean) => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
    collapseListeners.forEach((l) => l());
  }, []);
  return [value, set];
}

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  groups,
  collapsed,
  onNavigate,
}: {
  groups: NavGroup[];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { hasPermission, user } = useAuth();
  const visible = groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          !i.permission ||
          (user?.role === "ADMIN" && hasPermission(i.permission)),
      ),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <nav
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      aria-label="Main"
    >
      {visible.map((g) => (
        <div key={g.label} className="space-y-1">
          {!collapsed && (
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {g.label}
            </p>
          )}
          {g.items.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {collapsed && <span className="sr-only">{item.label}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Brand({ collapsed, area }: { collapsed?: boolean; area: string }) {
  return (
    <div
      className={cn(
        "flex h-16 items-center gap-2 border-b px-4",
        collapsed && "justify-center px-0",
      )}
    >
      {/* eslint-disable @next/next/no-img-element -- small static logos */}
      {collapsed ? (
        <img
          src="/assets/images/goviral-logo.webp"
          alt={APP_NAME}
          className="size-9 shrink-0 rounded-lg"
        />
      ) : (
        <div className="min-w-0">
          <img
            src="/assets/images/goviral-logo-light.webp"
            alt={APP_NAME}
            className="h-9 w-auto dark:hidden"
          />
          <img
            src="/assets/images/goviral-logo-dark.webp"
            alt={APP_NAME}
            className="hidden h-9 w-auto dark:block"
          />
          <p className="mt-0.5 text-xs text-muted-foreground">{area}</p>
        </div>
      )}
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}

export function AppShell({
  nav,
  area,
  children,
}: {
  nav: NavGroup[];
  area: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <Brand collapsed={collapsed} area={area} />
        <NavList groups={nav} collapsed={collapsed} />
        <div className={cn("border-t p-3", collapsed && "flex justify-center")}>
          <Button
            variant="ghost"
            size={collapsed ? "icon" : "sm"}
            className={cn(!collapsed && "w-full justify-start")}
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            {!collapsed && "Collapse"}
          </Button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
          <DialogPrimitive.Title className="sr-only">
            Navigation
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Main navigation links
          </DialogPrimitive.Description>
          <Brand area={area} />
          <NavList groups={nav} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          leading={
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu />
            </Button>
          }
        />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
