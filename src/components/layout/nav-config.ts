import {
  BadgeCheck,
  Banknote,
  ChartLine,
  FileText,
  GalleryHorizontal,
  Globe,
  Inbox,
  Landmark,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  MousePointerClick,
  IndianRupee,
  KeyRound,
  PiggyBank,
  Receipt,
  ScrollText,
  Settings,
  ShieldExclamationPoint,
  User,
  UserCog,
  Users,
  Wallet,
  Send,
} from "lucide-react";
import type * as React from "react";
import type { AdminPermission } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: AdminPermission;
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const ADMIN_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/analytics", label: "Click analytics", icon: MousePointerClick, permission: "REPORTS_VIEW" },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/admin/users", label: "Users", icon: Users, permission: "USERS_MANAGE" },
      { href: "/admin/influencers", label: "Influencers", icon: BadgeCheck, permission: "INFLUENCERS_MANAGE" },
      { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone, permission: "CAMPAIGNS_MANAGE" },
      { href: "/admin/verifications", label: "Activity review", icon: FileText, permission: "VERIFICATIONS_MANAGE" },
      { href: "/admin/support", label: "Support messages", icon: MessageCircle, permission: "USERS_MANAGE" },
      { href: "/admin/pin-requests", label: "Forgot PIN requests", icon: KeyRound, permission: "USERS_MANAGE" },
    ],
  },
  {
    label: "App content",
    items: [
      { href: "/admin/banners", label: "Banners", icon: GalleryHorizontal, permission: "CONFIG_MANAGE" },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/admin/website", label: "Website settings", icon: Globe, permission: "CONFIG_MANAGE", exact: true },
      { href: "/admin/website/enquiries", label: "Website enquiries", icon: Inbox, permission: "USERS_MANAGE" },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/admin/wallets", label: "Wallets", icon: Wallet, permission: "WALLETS_MANAGE" },
      { href: "/admin/topups", label: "Add money requests", icon: PiggyBank, permission: "WALLETS_MANAGE" },
      { href: "/admin/withdrawals", label: "Withdrawals", icon: Banknote, permission: "WITHDRAWALS_MANAGE" },
      { href: "/admin/prices", label: "Prices & payment", icon: IndianRupee, permission: "CONFIG_MANAGE" },
      { href: "/admin/payments", label: "Payment reports", icon: Receipt, permission: "REPORTS_VIEW" },
      { href: "/admin/money-audit", label: "Money audit", icon: Landmark, permission: "REPORTS_VIEW" },
    ],
  },
  {
    label: "Trust & safety",
    items: [
      { href: "/admin/fraud", label: "Fraud monitoring", icon: ShieldExclamationPoint, permission: "FRAUD_MANAGE" },
      { href: "/admin/audit-logs", label: "Audit logs", icon: ScrollText, permission: "AUDIT_VIEW" },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/admin/notifications", label: "Broadcast", icon: Send, permission: "NOTIFICATIONS_MANAGE" },
      { href: "/admin/admins", label: "Admins & roles", icon: UserCog, permission: "ADMINS_MANAGE" },
      { href: "/admin/settings", label: "System config", icon: Settings, permission: "CONFIG_MANAGE" },
    ],
  },
];

export const INFLUENCER_NAV: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/influencer", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/influencer/campaigns", label: "Campaigns", icon: Megaphone },
      { href: "/influencer/reports", label: "Reports", icon: ChartLine },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/influencer/profile", label: "Profile", icon: User }],
  },
];

/** Scopes for the admin top-bar search (each routes to a list page with `?q=`). */
export const ADMIN_SEARCH_SCOPES: { href: string; label: string; permission: AdminPermission }[] = [
  { href: "/admin/users", label: "Users", permission: "USERS_MANAGE" },
  { href: "/admin/influencers", label: "Influencers", permission: "INFLUENCERS_MANAGE" },
  { href: "/admin/campaigns", label: "Campaigns", permission: "CAMPAIGNS_MANAGE" },
  { href: "/admin/wallets", label: "Wallets", permission: "WALLETS_MANAGE" },
];
