import type { CampaignPlatform } from "./campaign-platform";

/**
 * Types mirroring docs/API_CONTRACT.md and backend/prisma/schema.prisma.
 * Money is always an integer number of paise. Dates are ISO-8601 UTC strings.
 */

export type Role = "USER" | "INFLUENCER" | "ADMIN";
export type AccountStatus = "ACTIVE" | "SUSPENDED" | "DELETED";
export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type CampaignStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "ACTIVE"
  | "PAUSED"
  | "REJECTED"
  | "COMPLETED"
  | "CANCELLED";
export type ActivityType =
  | "LINK_CLICK"
  | "WATCH_REEL"
  | "LIKE"
  | "COMMENT"
  | "SHARE"
  | "FOLLOW"
  | "SAVE"
  | "CUSTOM";
export type SubmissionStatus = "PENDING" | "APPROVED" | "REJECTED";
export type WalletTxnType = "CREDIT" | "DEBIT";
export type WalletTxnStatus = "PENDING" | "COMPLETED" | "REVERSED";
export type WalletTxnSource =
  | "REWARD"
  | "WITHDRAWAL"
  | "WITHDRAWAL_REVERSAL"
  | "ADJUSTMENT"
  | "CAMPAIGN_FUNDING"
  | "CAMPAIGN_REFUND"
  | "TOPUP";
export type WithdrawalStatus =
  "REQUESTED" | "APPROVED" | "PROCESSING" | "PAID" | "REJECTED" | "FAILED";
export type PaymentStatus = "INITIATED" | "SUCCESS" | "FAILED";
export type PayoutMethod = "UPI" | "BANK_TRANSFER";
export type FraudSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type FraudStatus = "OPEN" | "REVIEWED" | "DISMISSED" | "ACTION_TAKEN";
export type NotificationType =
  "SYSTEM" | "CAMPAIGN" | "REWARD" | "WALLET" | "VERIFICATION" | "WITHDRAWAL";
export type AdminPermission =
  | "USERS_MANAGE"
  | "INFLUENCERS_MANAGE"
  | "CAMPAIGNS_MANAGE"
  | "VERIFICATIONS_MANAGE"
  | "WALLETS_MANAGE"
  | "WITHDRAWALS_MANAGE"
  | "FRAUD_MANAGE"
  | "NOTIFICATIONS_MANAGE"
  | "CONFIG_MANAGE"
  | "ADMINS_MANAGE"
  | "AUDIT_VIEW"
  | "REPORTS_VIEW";

export const ROLES: Role[] = ["USER", "INFLUENCER", "ADMIN"];
export const ACCOUNT_STATUSES: AccountStatus[] = [
  "ACTIVE",
  "SUSPENDED",
  "DELETED",
];
export const VERIFICATION_STATUSES: VerificationStatus[] = [
  "PENDING",
  "VERIFIED",
  "REJECTED",
];
export const CAMPAIGN_STATUSES: CampaignStatus[] = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "ACTIVE",
  "PAUSED",
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
];
export const ACTIVITY_TYPES: ActivityType[] = [
  "LINK_CLICK",
  "WATCH_REEL",
  "LIKE",
  "COMMENT",
  "SHARE",
  "FOLLOW",
  "SAVE",
  "CUSTOM",
];
export const SUBMISSION_STATUSES: SubmissionStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
];
export const WITHDRAWAL_STATUSES: WithdrawalStatus[] = [
  "REQUESTED",
  "APPROVED",
  "PROCESSING",
  "PAID",
  "REJECTED",
  "FAILED",
];
export const PAYMENT_STATUSES: PaymentStatus[] = [
  "INITIATED",
  "SUCCESS",
  "FAILED",
];
export const FRAUD_SEVERITIES: FraudSeverity[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
];
export const FRAUD_STATUSES: FraudStatus[] = [
  "OPEN",
  "REVIEWED",
  "DISMISSED",
  "ACTION_TAKEN",
];
export const ADMIN_PERMISSIONS: AdminPermission[] = [
  "USERS_MANAGE",
  "INFLUENCERS_MANAGE",
  "CAMPAIGNS_MANAGE",
  "VERIFICATIONS_MANAGE",
  "WALLETS_MANAGE",
  "WITHDRAWALS_MANAGE",
  "FRAUD_MANAGE",
  "NOTIFICATIONS_MANAGE",
  "CONFIG_MANAGE",
  "ADMINS_MANAGE",
  "AUDIT_VIEW",
  "REPORTS_VIEW",
];

/** Some backends serialise BigInt money as strings; the UI accepts both. */
export type Paise = number | string;

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  unreadCount?: number;
  totalPaise?: Paise;
  [key: string]: unknown;
}

export interface UserProfile {
  fullName: string | null;
  avatarUrl: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  city: string | null;
  state: string | null;
  instagramHandle: string | null;
  upiId: string | null;
}

export interface SocialAccount {
  id: string;
  platform: "INSTAGRAM" | string;
  handle: string;
  profileUrl: string;
  followersCount: number | null;
  isPrimary: boolean;
}

export interface Influencer {
  id: string;
  userId: string;
  displayName: string;
  bio: string | null;
  category: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  verifiedAt: string | null;
  socialAccounts: SocialAccount[];
  createdAt: string;
}

export interface AdminInfo {
  fullName: string;
  isSuperAdmin: boolean;
  permissions: AdminPermission[];
}

export interface User {
  id: string;
  phone: string;
  email: string | null;
  role: Role;
  status: AccountStatus;
  createdAt: string;
  profile: UserProfile | null;
  influencer: Influencer | null;
  admin: AdminInfo | null;
}

export interface Wallet {
  id: string;
  availablePaise: Paise;
  pendingPaise: Paise;
  lockedPaise: Paise;
  lifetimeEarnedPaise: Paise;
  currency: "INR";
}

export interface WalletTxn {
  id: string;
  type: WalletTxnType;
  source: WalletTxnSource;
  status: WalletTxnStatus;
  amountPaise: Paise;
  balanceAfterPaise: Paise;
  description: string | null;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  instructions: string | null;
  rewardPaise: Paise;
  requiresEvidence: boolean;
  maxPerUser: number;
  isActive: boolean;
}

export interface CampaignLink {
  id: string;
  code: string;
  label: string | null;
  isActive: boolean;
  url: string;
  createdAt: string;
}

export interface CampaignBudget {
  totalPaise: Paise;
  reservedPaise: Paise;
  spentPaise: Paise;
  remainingPaise: Paise;
}

export interface CampaignStats {
  totalClicks: number;
  uniqueClicks: number;
  repeatClicks: number;
  verifiedConversions: number;
  pendingActivities: number;
  rejectedActivities: number;
  budgetTotalPaise: Paise;
  budgetSpentPaise: Paise;
  budgetReservedPaise: Paise;
  budgetRemainingPaise: Paise;
  utilizationPct: number;
}

export interface Campaign {
  id: string;
  influencerId: string;
  title: string;
  description: string;
  instructions: string | null;
  imageUrl: string | null;
  /** Post, video or review link of any supported platform. */
  reelUrl: string;
  platform?: CampaignPlatform;
  /** Name of the app (also for apps the admin added). */
  platformName?: string;
  /** Count-based campaign (e.g. 100 likes); null = price per link. */
  target?: CampaignTarget | null;
  status: CampaignStatus;
  rejectionReason: string | null;
  startDate: string;
  endDate: string;
  createdAt: string;
  influencer: {
    id: string;
    displayName: string;
    socialAccounts: SocialAccount[];
  };
  budget: CampaignBudget | null;
  activities: Activity[];
  links?: CampaignLink[];
  /** Owner / admin only: price taken from the influencer's wallet (0 after a refund). */
  feePaise?: Paise;
  /** Owner / admin only: the platform fee inside feePaise. */
  platformFeePaise?: Paise;
  /** Owner / admin only: given back for likes (or people) that did not come. */
  refundedPaise?: Paise;
  /** Count-based campaigns: places for users. */
  slots?: {
    totalSlots: number;
    completedSlots: number;
    reservedSlots: number;
    availableSlots: number;
    batchSize: number;
  } | null;
  stats?: CampaignStats;
}

/** One user holding a slot of a count-based campaign. */
export interface BatchPerson {
  id: string;
  slotNo: number;
  status: "RESERVED" | "COMPLETED";
  inReview: boolean;
  reservedAt: string | null;
  completedAt: string | null;
  user: { id: string; fullName: string | null; phone: string };
}
/** GET /campaigns/:id/batches */
export interface CampaignBatches {
  totalSlots: number;
  completedSlots: number;
  reservedSlots: number;
  availableSlots: number;
  waiting: number;
  batchSize: number;
  batches: {
    batchNo: number;
    total: number;
    completed: number;
    reserved: number;
    available: number;
  }[];
  batchNo: number;
  people: BatchPerson[];
}
/** Admin setting, taken from inside the price. FIXED = paise per link, PERCENT = percent of the price. */
export interface PlatformFee {
  type: "FIXED" | "PERCENT";
  value: number;
}

export interface DailyClicks {
  date: string;
  total: number;
  unique: number;
  repeat?: number;
}

export interface DeviceCount {
  deviceType: string | null;
  count: number;
}

export type CampaignStatsDetail = CampaignStats & {
  daily: DailyClicks[];
  devices: DeviceCount[];
};

export interface EvidenceFile {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface UserSummary {
  id: string;
  phone: string;
  email?: string | null;
  role?: Role;
  status?: AccountStatus;
  profile?: Pick<
    UserProfile,
    "fullName" | "avatarUrl" | "instagramHandle" | "upiId"
  > | null;
}

export interface Submission {
  id: string;
  campaignId: string;
  activityId: string;
  userId: string;
  status: SubmissionStatus;
  note: string | null;
  instagramUsername: string | null;
  rewardPaise: Paise;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  evidenceFiles: EvidenceFile[];
  activity: { id: string; type: ActivityType; title: string };
  campaign: {
    id: string;
    title: string;
    imageUrl: string | null;
    platform?: CampaignPlatform;
    platformName?: string;
  };
  user?: UserSummary;
  duplicateEvidence?: boolean;
}

export interface Withdrawal {
  id: string;
  amountPaise: Paise;
  method: PayoutMethod;
  upiId: string | null;
  accountHolder: string | null;
  accountNumberMasked: string | null;
  ifsc: string | null;
  status: WithdrawalStatus;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
  payment?: { providerRef: string | null; status: PaymentStatus } | null;
  user?: UserSummary;
}

export interface PaymentTransaction {
  id: string;
  withdrawalId: string;
  amountPaise: Paise;
  provider: string;
  providerRef: string | null;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: string;
  updatedAt?: string;
  withdrawal?: Partial<Withdrawal> & { user?: UserSummary };
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: unknown;
  readAt: string | null;
  createdAt: string;
}

export interface FraudFlag {
  id: string;
  userId: string | null;
  entityType: string;
  entityId: string | null;
  reason: string;
  details: unknown;
  severity: FraudSeverity;
  status: FraudStatus;
  reviewedAt: string | null;
  createdAt: string;
  user?: UserSummary | null;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorRole: Role | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  actor?: { id?: string; phone?: string | null; email?: string | null } | null;
}

export interface RewardRule {
  id: string;
  activityType: ActivityType;
  defaultRewardPaise: Paise;
  minRewardPaise: Paise;
  maxRewardPaise: Paise;
  requiresEvidence: boolean;
  isEnabled: boolean;
}

export type TopupStatus = "PENDING" | "APPROVED" | "REJECTED";

/** Money an influencer adds to their wallet; an admin checks the payment and approves it. */
export interface Topup {
  id: string;
  amountPaise: Paise;
  utr: string;
  screenshotUrl: string | null;
  status: TopupStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user?: UserSummary;
}

export type PinRequestStatus = "PENDING" | "ALLOWED" | "REJECTED";

/** "Forgot PIN" asked from a phone the account was not used on. */
export interface PinRequest {
  id: string;
  status: PinRequestStatus;
  createdAt: string;
  handledAt: string | null;
  user: UserSummary;
}

export type SupportTicketStatus = "OPEN" | "DONE";

/** A message sent from Help & support in the app. */
export interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  user: UserSummary;
}

/** Admin settings `payment.receiver`: where influencers send money. */
export interface PaymentReceiver {
  upiId: string;
  payeeName: string;
  bankDetails: string;
}

/** A price with the platform fee that is inside it. */
export interface PriceChoice {
  count: number;
  pricePaise: number;
  platformFeePaise?: number;
}

/** GET /campaigns/fees */
export interface CountTaskOption {
  task: "INSTAGRAM_LIKE" | "YOUTUBE_SHORT" | "YOUTUBE_LONG";
  platform: string;
  name: string;
  unit: string;
  /** Each choice with its full price, e.g. 50 likes ₹20. */
  options: PriceChoice[];
  pricePaise: number;
  min: number;
  max: number;
  watchMinutes: number | null;
}
export interface CampaignTarget {
  task: string;
  count: number;
}

export interface CampaignFees {
  /** The part of each app's price that is the platform fee. */
  platformFeesPaise?: Partial<Record<CampaignPlatform, number>>;
  feesPaise: Partial<Record<CampaignPlatform, number>>;
  /** Apps switched on by the admin for new campaigns. */
  enabled?: Partial<Record<CampaignPlatform, boolean>>;
  /** Count-based tasks switched on (e.g. Instagram likes). */
  countTasks?: CountTaskOption[];
  /** Apps the admin added. */
  custom?: { key: string; name: string; domains: string[] }[];
  /** Spendable wallet money (influencers only). */
  availablePaise: number | null;
}

export type BannerPlatform =
  "GOOGLE_REVIEW" | "YOUTUBE" | "FACEBOOK" | "INSTAGRAM_REELS" | "GENERAL";

/** Body for creating or replacing a banner. */
export interface BannerInput {
  platform: BannerPlatform;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface Banner extends BannerInput {
  id: string;
}

/** Public website settings (config key website.content). Empty = not shown. */
export interface WebsiteContent {
  phone: string;
  whatsapp: string;
  instagramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  refundUrl: string;
  appUrl: string;
  heroImageUrl: string;
  aboutImageUrl: string;
}

export type WebsiteEnquiryStatus = "NEW" | "DONE";

/** A message from the Contact form on the public website. */
export interface WebsiteEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  service: string;
  message: string;
  status: WebsiteEnquiryStatus;
  handledAt: string | null;
  createdAt: string;
}

/** Public business details (GET /support/contact). */
export interface SupportContact {
  businessName: string;
  address: string;
  email: string;
  hours: string;
  grievanceOfficer: string;
}

export interface SystemConfigEntry {
  key: string;
  value: unknown;
  description: string | null;
  updatedAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

export interface AdminDashboard {
  users: number;
  influencers: number;
  pendingInfluencers: number;
  activeCampaigns: number;
  pendingCampaigns: number;
  pendingSubmissions: number;
  pendingWithdrawals: number;
  openFraudFlags: number;
  totalClicks: number;
  uniqueClicks: number;
  totalRewardsPaise: Paise;
  totalPaidOutPaise: Paise;
  clicksLast30Days: DailyClicks[];
  signupsLast30Days: { date: string; count: number }[];
  payoutsLast30Days: { date: string; amountPaise: Paise }[];
}

export interface InfluencerDashboard {
  totals: CampaignStats;
  campaignsByStatus: Partial<Record<CampaignStatus, number>>;
  recentCampaigns: Campaign[];
  clicksLast30Days: DailyClicks[];
}

export interface ClickAnalytics {
  daily: DailyClicks[];
  topCampaigns: {
    campaignId: string;
    title: string;
    total: number;
    unique: number;
  }[];
  devices: DeviceCount[];
}

export type AdminInfluencer = Influencer & {
  user?: UserSummary;
  campaignsCount?: number;
};
export type AdminWallet = Wallet & { userId?: string; user?: UserSummary };
export type AdminUserDetail = User & {
  wallet?: Wallet | null;
  recentTransactions?: WalletTxn[];
  submissionsCount?: number;
  deletionRequestedAt?: string | null;
  lastLoginAt?: string | null;
  /** Approved and pending rewards per app. */
  earningsByApp?: {
    platform: CampaignPlatform;
    name?: string;
    earnedPaise: number;
    pendingPaise: number;
    approvedCount: number;
  }[];
};

export interface PublicLinkResponse {
  campaign: Partial<Campaign> & Pick<Campaign, "id" | "title">;
  link: CampaignLink;
}

export interface ClickResponse {
  clickId: string;
  isUnique: boolean;
  redirectUrl: string;
}

// ── Money audit (admin) ──
export interface MoneyAuditBalance {
  availablePaise: number;
  pendingPaise: number;
  lockedPaise: number;
  totalPaise: number;
  wallets: number;
}
export interface MoneyAuditInfluencer {
  userId: string;
  name: string | null;
  phone: string;
  addedPaise: number;
  campaignFeesPaise: number;
  refundsPaise: number;
  balancePaise: number;
}
export interface MoneyAuditUser {
  userId: string;
  name: string | null;
  phone: string;
  earnedPaise: number;
  waitingPaise: number;
  withdrawnPaise: number;
  balancePaise: number;
}
export interface MoneyAudit {
  from: string;
  to: string;
  period: {
    topupsPaise: number;
    topupsCount: number;
    campaignFeesPaise: number;
    campaignFeesCount: number;
    refundsPaise: number;
    refundsCount: number;
    incomePaise: number;
    /** Part of incomePaise. */
    platformFeesPaise: number;
    rewardsPaidPaise: number;
    rewardsPaidCount: number;
    rewardsWaitingPaise: number;
    rewardsWaitingCount: number;
    withdrawalsPaidPaise: number;
    withdrawalsPaidCount: number;
    adjustmentsInPaise: number;
    adjustmentsOutPaise: number;
    profitPaise: number;
  };
  now: {
    influencerBalance: MoneyAuditBalance;
    userBalance: MoneyAuditBalance;
    withdrawalsOpenPaise: number;
    withdrawalsOpenCount: number;
    openingBalancePaise: number;
    openingAsOf: string;
    topupsAllTimePaise: number;
    withdrawalsPaidAllTimePaise: number;
    bankShouldHavePaise: number;
    liveRewardsPaise: number;
    yoursPaise: number;
  };
  daily: MoneyAuditDay[];
  influencers: MoneyAuditInfluencer[];
  users: MoneyAuditUser[];
}
export interface MoneyAuditDay {
  date: string;
  inPaise: number;
  outPaise: number;
  incomePaise: number;
  rewardsPaise: number;
  bankPaise: number | null;
}
