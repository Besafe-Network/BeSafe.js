// ---------------------------------------------------------------------------
// BeSafe Network Developer API v2 — response & request types
// ---------------------------------------------------------------------------

export type TrustIndex = 'BLACKLISTED' | 'CAUTION' | 'TRUSTED' | 'ALL CLEAR' | string;
export type ThreatLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type KeyTier = 'read' | 'write' | 'admin';

export interface VRChatAccountRef {
  vrchatUserId: string;
  vrchatUsername: string;
  isPrimary: boolean;
}

export interface BanCaseSummary {
  caseNumber: string;
  title: string;
  severity: string;
  status: string;
  evidenceCount: number;
}

export interface UserProfile {
  found: boolean;
  id: string | null;
  username?: string;
  displayName?: string;
  avatarUrl?: string | null;
  trustIndex: TrustIndex;
  threatLevel: ThreatLevel;
  reputation?: {
    score: number;
    vouchCount: number;
    negativeCount: number;
    warningsCount: number;
    isTrusted: boolean;
  };
  ban?: {
    isBanned: boolean;
    reason: string | null;
    severity: string | null;
    bannedBy: string | null;
    bannedAt: string | null;
    /** Evidence links attached to the ban — case links preferred, user-level as fallback */
    evidence?: string[];
    case: BanCaseSummary | null;
  };
  flags?: {
    isDangerous: boolean;
    isThreat: boolean;
    isSuspicious: boolean;
    isTrusted: boolean;
    isVerified: boolean;
    isAdult: boolean;
  };
  unbanHistory?: any[];
  vrchatAccounts?: VRChatAccountRef[];
  /** All known Discord identities — primary first, alts from ban-case linkage after. */
  discordAccounts?: Array<{ discordId: string; username: string; isPrimary: boolean }>;
  watchlistUrl?: string | null;
  message?: string;
}

export interface QuickCheckResult {
  found: boolean;
  id?: string;
  isBanned: boolean;
  isThreat: boolean;
  isDangerous: boolean;
  isTrusted: boolean;
  isVerified: boolean;
  trustIndex: TrustIndex;
  threatLevel: ThreatLevel;
  reputationScore: number;
  banReason?: string | null;
  caseNumber?: string | null;
}

export interface LookupResult {
  platform: 'discord' | 'vrchat';
  discordId: string | null;
  tag: string | null;
  vrchatUserId: string | null;
  vrchatUsername: string | null;
  isBanned: boolean;
  isDangerous: boolean;
  reputation: number;
  isVerified: boolean;
}

export interface LookupResponse {
  count: number;
  results: LookupResult[];
}

export interface WatchlistEntry {
  caseNumber: string | null;
  id: string;
  displayName: string;
  avatarUrl: string | null;
  reason: string | null;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | string;
  trustIndex: TrustIndex;
  isBanned: boolean;
  status: string;
  evidenceCount: number;
  discordAccounts: Array<{ discordId: string; username?: string }>;
  vrchatAccounts: Array<{ vrchatUserId?: string; vrchatUsername?: string }>;
  addedAt: string;
  updatedAt: string;
}

export interface WatchlistResponse {
  count: number;
  /** True when the since parameter filtered this response to changes only */
  incremental: boolean;
  /** Pass this back as since on the next poll for incremental sync */
  syncedAt: string;
  results: WatchlistEntry[];
}

export interface BanResponse {
  success: boolean;
  banned?: boolean;
  unbanned?: boolean;
  userId: string;
  enforcementQueued: boolean;
  /** Present on ban creation — the case all linked accounts are attached to */
  caseNumber?: string | null;
  /** Account counts recorded on the case at ban time */
  linkedAccounts?: { discord: number; vrchat: number };
  message?: string;
}

export interface LinkAccountsOptions {
  /** Additional Discord snowflake IDs to link to the ban case */
  discordIds?: string[];
  /** Additional VRChat user IDs (usr_...) to link to the ban case */
  vrchatUserIds?: string[];
}

export interface LinkAccountsResponse {
  success: boolean;
  caseNumber: string;
  linkedAccounts: { discord: number; vrchat: number };
  enforcementQueued: boolean;
  message?: string;
}

export interface ReportResponse {
  success: boolean;
  reportId: string;
  accessToken: string;
}

export interface AppealResponse {
  success: boolean;
  appealId: string;
  accessToken: string;
}

export interface ReputationResponse {
  success: boolean;
  userId: string;
  previousScore: number;
  newScore: number;
  trustIndex: TrustIndex;
}

export interface BatchCheckResult {
  /** The ID exactly as passed in the request */
  input: string;
  found: boolean;
  id?: string;
  isBanned: boolean;
  isThreat: boolean;
  isDangerous: boolean;
  isTrusted: boolean;
  isVerified: boolean;
  trustIndex: string;
  threatLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  reputationScore: number;
  banReason?: string | null;
  caseNumber?: string | null;
}

export interface BatchCheckResponse {
  count: number;
  results: BatchCheckResult[];
}

export interface UserVerificationStatus {
  userId: string;
  /** Whether staff have confirmed the user's age */
  isVerified: boolean;
  /** ISO date string — present whenever a dob is on file, verified or not */
  dob: string | null;
  /** Exact age in whole years — null when dob unknown */
  age: number | null;
  isAdult: boolean;
  verifiedAt: string | null;
}

export interface VerificationResponse {
  success: boolean;
  requestId: string;
  status: 'pending';
  message: string;
}

export interface VerificationStatus {
  requestId: string;
  userId: string;
  status: 'pending' | 'approved' | 'rejected';
  isVerified: boolean;
  /** Present only once approved — never exposed for pending/rejected requests */
  dob?: string;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface BanlistEntry {
  id: string;
  type: 'discord' | 'vrchat';
  targetId: string;
  reason: string;
  addedAt: string;
}

export interface Banlist {
  listId: string;
  name: string;
  entryCount: number;
  entries: BanlistEntry[];
}

export interface BanlistExportItem {
  type: 'discord' | 'vrchat';
  id: string;
  reason: string;
  addedAt?: string;
}

export interface BanlistEntryResponse {
  success: boolean;
  entryId: string;
  listId: string;
  enforcementQueued: boolean;
}

export interface GuildSettings {
  autoBanEnabled?: boolean;
  autoUnbanDiscordEnabled?: boolean;
  autoUnbanVRChatEnabled?: boolean;
  vrchatBotEnabled?: boolean;
  vrchatGroupId?: string;
  vrchatAutoBanEnabled?: boolean;
  vrchatMutualsCheckEnabled?: boolean;
  vrchatMutualsCheckChannelId?: string;
  staffChannelId?: string;
  staffRoleId?: string;
  logChannelId?: string;
  verificationEnabled?: boolean;
  verificationRoleId?: string;
  ageRoleEnabled?: boolean;
  ageRoleId?: string;
  autoAssignAgeRole?: boolean;
  disableAgeVerifyCommand?: boolean;
  autoBanThreshold?: number;
  warningThreshold?: number;
  tempBanDuration?: number;
  customBanlistId?: string;
  banlistSelectionMode?: 'global' | 'custom' | 'both';
  // Security suite — see the dashboard security section for what each does
  minAccountAgeDays?: number;
  altAccountAction?: 'alert' | 'quarantine' | 'kick';
  quarantineRoleId?: string;
  raidDetectionEnabled?: boolean;
  raidJoinThreshold?: number;
  raidJoinWindowSeconds?: number;
  raidAction?: 'lockdown' | 'alert';
  raidKickNewMembers?: boolean;
  raidLockdownMinutes?: number;
  scamLinkProtectionEnabled?: boolean;
  scamLinkAction?: 'delete' | 'timeout' | 'kick';
  modmailEnabled?: boolean;
  modmailChannelId?: string;
  antiNukeEnabled?: boolean;
  antiNukeAction?: 'alert' | 'strip';
  antiNukeThreshold?: number;
  antiNukeWindowSeconds?: number;
  vrchatAutoAcceptJoinRequests?: boolean;
  vrchatAutoAcceptRequireVerified?: boolean;
  securityDigestEnabled?: boolean;
  publicListing?: {
    isListed: boolean;
    description: string;
    category: string;
  };
}

export interface GuildSettingsResponse {
  guildId: string;
  name: string;
  settings: GuildSettings;
  success?: boolean;
}

export interface SyncBansResponse {
  success: boolean;
  guildId: string;
  syncQueued: boolean;
  targetsEnforced: number;
  syncedAt: string;
}

export interface KeyApplicationResponse {
  success: boolean;
  requestId: string;
  status: string;
  tier: KeyTier;
  message: string;
}

export interface KeyStatusResponse {
  count: number;
  applications: Array<{
    requestId: string;
    botName: string;
    status: 'pending' | 'approved' | 'rejected';
    tier: KeyTier;
    createdAt: string;
  }>;
}

// ---------------------------------------------------------------------------
// Request option types
// ---------------------------------------------------------------------------

export interface BanOptions {
  /** Target Discord Snowflake ID */
  userId: string;
  /** Reason for the global ban */
  reason: string;
  /** Linked VRChat User ID (usr_...) — merged into vrchatUserIds when both are given */
  vrchatUserId?: string;
  /** Multiple linked VRChat User IDs — all enforced and case-linked */
  vrchatUserIds?: string[];
  /** Additional linked Discord snowflake IDs — all enforced and case-linked */
  discordIds?: string[];
  /** Evidence URLs */
  evidence?: string[];
}

export interface ScamDomainSubmitOptions {
  /** Domains or full URLs — protocol/www/paths are stripped server-side. Max 50 per call. */
  domains: string[];
  /** Audit reason recorded with the submission */
  reason?: string;
}

export interface ScamDomainCheckOptions {
  /** Links/domains to check individually — max 100. Protocol/paths stripped server-side. */
  links?: string[];
  /** Free message text — hostnames extracted with the same zero-width-resistant
   *  logic the enforcement scanner uses; only blocked matches are returned. */
  text?: string;
}

export interface ScamDomainCheckResult {
  input?: string;
  domain: string;
  isBlocked: boolean;
  /** The blocklist entry that matched — parent domain when matchType is subdomain */
  matchedDomain: string | null;
  matchType: 'exact' | 'subdomain' | null;
  reason?: string | null;
  since?: string | null;
  error?: string;
}

export interface ScamDomainCheckResponse {
  mode: 'links' | 'text';
  blockedCount: number;
  /** links mode — per-entry verdicts */
  count?: number;
  results?: ScamDomainCheckResult[];
  /** text mode — true when any extracted host is blocked */
  isBlocked?: boolean;
  hostsScanned?: number;
  blocked?: ScamDomainCheckResult[];
}

export interface ScamDomainSubmitResponse {
  success: boolean;
  /** Newly added to the network blocklist */
  submitted: number;
  /** Already present — no-op */
  duplicates: number;
  /** Per-entry rejection reasons (invalid format, protected platform) */
  rejected: Array<{ input: string; error: string }>;
  /** Normalized domains that were newly accepted */
  domains: string[];
  message?: string;
}

export interface ReportOptions {
  /** Subject Discord or VRChat User ID */
  targetUserId: string;
  /** Report reason/details */
  reason: string;
  /** Reporter user ID in your system */
  reporterUserId?: string;
  /** Evidence URLs */
  evidence?: string[];
}

export interface AppealOptions {
  /** Appellant Discord or VRChat User ID */
  userId: string;
  /** Contact email for the appellant */
  email: string;
  /** Appeal justification */
  reason: string;
}

export interface ReputationOptions {
  /** Score adjustment, clamped to ±50 (use this or rating) */
  delta?: number;
  /** 1 (vouch) or -1 (flag) — alternative to delta */
  rating?: 1 | -1;
  /** Rater identifier when using rating */
  raterId?: string;
  /** Audit reason for the adjustment */
  reason?: string;
}

export interface VerificationOptions {
  /** Target Discord User ID */
  userId: string;
  /** Base64-encoded ID document photo */
  idPhoto: string;
  /** Base64-encoded face photo */
  facePhoto: string;
  /** Date of birth (ISO 8601 string or Date) */
  dob: string | Date;
  /** User contact email — they are notified here once staff approve or reject */
  email: string;
  /** Display username, helps investigators match the request */
  username?: string;
}

export interface BanlistEntryOptions {
  type: 'discord' | 'vrchat';
  /** Discord Snowflake or VRChat User ID */
  targetId: string;
  reason?: string;
}

export interface KeyApplicationOptions {
  /** Your project or bot name */
  projectName: string;
  /** Developer contact email */
  contactEmail: string;
  /** Intended use case description */
  intendedUse: string;
  /** read = safety intelligence only; write = + reports, appeals, reputation (admin keys are staff-issued) */
  tier: KeyTier;
  /** Your Discord user ID */
  ownerDiscordId?: string;
  /** Approximate server count */
  serverCount?: number;
}

// ---------------------------------------------------------------------------
// AI Evidence Analysis (premium endpoints)
// ---------------------------------------------------------------------------

export interface EvidenceAnalyzeOptions {
  /**
   * The evidence text dump — chat logs, moderator notes, anything.
   * Max 150,000 characters. Required unless links are provided.
   */
  content?: string;
  /**
   * Evidence URLs (drive folders, screenshots, videos…). The first ~10 are
   * opened server-side and indexed — Google Drive folders are listed, Google
   * Docs/Sheets exported to text, web pages stripped to text, and images are
   * visually analyzed by the AI. Publicly-shared links work best; private or
   * expired links are reported honestly in the analysis. Max 50.
   */
  links?: string[];
  /** Optional extra instructions/background for the analyzer (max 2000 chars). */
  context?: string;
  /** Optional hint identifying the primary suspect — a name or id. */
  subjectHint?: string;
}

export type EvidenceAccountRole = 'primary' | 'alt' | 'associate' | 'victim' | 'witness' | 'unknown';

export interface EvidenceDiscordAccount {
  id: string;
  username: string;
  role: EvidenceAccountRole;
  profileUrl: string;
  /**
   * 'verbatim' — the id literally appears in the input or fetched link
   * contents (regex-verified, hallucination-proof). 'image' — transcribed by
   * the AI from a screenshot; format-valid but not machine-verifiable, treat
   * with appropriate scrutiny.
   */
  provenance?: 'verbatim' | 'image';
}

export interface EvidenceVRChatAccount {
  id: string;
  username: string;
  role: EvidenceAccountRole;
  profileUrl: string;
  /** See EvidenceDiscordAccount.provenance */
  provenance?: 'verbatim' | 'image';
}

export interface EvidenceItem {
  url: string;
  type: 'drive' | 'image' | 'video' | 'document' | 'screenshot' | 'chat-log' | 'profile' | 'other';
  /** One short sentence describing what this piece of evidence shows — may be empty for uncataloged input links */
  description: string;
}

export interface EvidenceAnalysis {
  /** True only when an offender identifier, evidence, and a coherent offense picture are all present */
  complete: boolean;
  /** Exactly what is missing for a complete case */
  missingInfo: string[];
  /** Plain-language ban reason — ready to pass to bans.create() */
  reason: string;
  /** Staff-facing summary of what the evidence shows */
  summary: string;
  offenses: string[];
  severityRecommendation: 'permanent' | 'temporary' | 'watch' | 'insufficient-evidence';
  confidence: 'high' | 'medium' | 'low';
  primarySubject: {
    displayName: string;
    /** Empty when no Discord id was found for the offender */
    discordId: string;
    /** Empty when no VRChat id was found for the offender */
    vrchatUserId: string;
  };
  discordAccounts: EvidenceDiscordAccount[];
  vrchatAccounts: EvidenceVRChatAccount[];
  /**
   * Snowflakes found in the dump that the AI did not classify as a user
   * account — chat-log exports are full of message/channel ids that are not
   * people. Listed for transparency/recall so no id is ever silently dropped,
   * but these should NOT be treated as offender accounts.
   */
  unclassifiedDiscordIds: string[];
  evidence: EvidenceItem[];
  counts: {
    discordAccounts: number;
    vrchatAccounts: number;
    evidenceLinks: number;
    unclassifiedDiscordIds: number;
  };
}

export interface EvidenceAnalyzeResponse {
  success: boolean;
  analysis: EvidenceAnalysis;
  /** The Gemini model that produced the analysis */
  model: string;
  processingMs: number;
  /** Server-side link indexing: which evidence URLs were opened and read */
  linkFetch?: {
    /** Links successfully opened and fed to the AI */
    opened: number;
    /** Images visually analyzed by the AI (multimodal input) */
    images: number;
    /** Links that could not be opened (private, expired, unsupported) */
    failed: number;
    notes: Array<{ url: string; ok: boolean; note: string }>;
  };
}
