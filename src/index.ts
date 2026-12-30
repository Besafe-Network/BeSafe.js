import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  AppealOptions,
  AppealResponse,
  Banlist,
  BanlistEntryOptions,
  BanlistEntryResponse,
  BanlistExportItem,
  BanOptions,
  BanResponse,
  EvidenceAnalyzeOptions,
  EvidenceAnalyzeResponse,
  GuildSettings,
  GuildSettingsResponse,
  KeyApplicationOptions,
  KeyApplicationResponse,
  KeyStatusResponse,
  LinkAccountsOptions,
  LinkAccountsResponse,
  LookupResponse,
  QuickCheckResult,
  ReportOptions,
  ReportResponse,
  ScamDomainCheckOptions,
  ScamDomainCheckResponse,
  ScamDomainSubmitOptions,
  ScamDomainSubmitResponse,
  ReputationOptions,
  ReputationResponse,
  SyncBansResponse,
  UserProfile,
  BatchCheckResponse,
  UserVerificationStatus,
  VerificationOptions,
  VerificationResponse,
  VerificationStatus,
  WatchlistResponse
} from './types.js';

export * from './types.js';

const DEFAULT_BASE_URL = 'https://besafe-network.com';

/** Error thrown for non-2xx API responses. */
export class BeSafeApiError extends Error {
  public readonly statusCode: number;
  public readonly responseBody: any;

  constructor(statusCode: number, body: any, endpoint: string) {
    const serverMessage = body && typeof body === 'object' && typeof body.error === 'string'
      ? body.error
      : `HTTP ${statusCode}`;
    super(`BeSafe API error on ${endpoint}: ${serverMessage}`);
    this.name = 'BeSafeApiError';
    this.statusCode = statusCode;
    this.responseBody = body;
  }
}

/** Error thrown when the request never reached the API (network failure, DNS, timeout). */
export class BeSafeNetworkError extends Error {
  constructor(message: string) {
    super(`BeSafe network error: ${message}`);
    this.name = 'BeSafeNetworkError';
  }
}

export interface BeSafeClientOptions {
  /**
   * Your BeSafe Developer API key (bs_...). Required for everything except
   * key application/status endpoints.
   */
  apiKey?: string;
  /** API origin. Defaults to https://besafe-network.com */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to 15000. */
  timeout?: number;
}

export class BeSafeClient {
  private readonly http: AxiosInstance;

  readonly users: UsersNamespace;
  readonly bans: BansNamespace;
  readonly reports: ReportsNamespace;
  readonly appeals: AppealsNamespace;
  readonly verifications: VerificationsNamespace;
  readonly watchlist: WatchlistNamespace;
  readonly banlists: BanlistsNamespace;
  readonly guilds: GuildsNamespace;
  readonly keys: KeysNamespace;
  readonly scamDomains: ScamDomainsNamespace;
  readonly evidence: EvidenceNamespace;

  /** Cross-platform search by Discord/VRChat ID or username fragment. */
  lookup(query: string): Promise<LookupResponse> {
    return request<LookupResponse>(this.http, 'get', '/lookup', undefined, { q: query });
  }

  constructor(options: BeSafeClientOptions = {}) {
    const baseURL = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.http = axios.create({
      baseURL: `${baseURL}/api/v2`,
      timeout: options.timeout ?? 15000,
      headers: options.apiKey ? { 'x-api-key': options.apiKey } : {},
      // We do our own error handling so every status reaches the interceptor.
      validateStatus: () => true
    });

    this.users = new UsersNamespace(this.http);
    this.bans = new BansNamespace(this.http);
    this.reports = new ReportsNamespace(this.http);
    this.appeals = new AppealsNamespace(this.http);
    this.verifications = new VerificationsNamespace(this.http);
    this.watchlist = new WatchlistNamespace(this.http);
    this.banlists = new BanlistsNamespace(this.http);
    this.guilds = new GuildsNamespace(this.http);
    this.keys = new KeysNamespace(this.http);
    this.scamDomains = new ScamDomainsNamespace(this.http);
    this.evidence = new EvidenceNamespace(this.http);
  }

  /**
   * Apply for a Developer API key without needing an existing client/key.
   * Applications are reviewed by staff and approved keys are emailed out.
   */
  static async applyForKey(
    application: KeyApplicationOptions,
    baseUrl: string = DEFAULT_BASE_URL
  ): Promise<KeyApplicationResponse> {
    const client = new BeSafeClient({ baseUrl });
    return client.keys.apply(application);
  }
}

// ---------------------------------------------------------------------------
// Shared request helper — turns HTTP error statuses into typed exceptions.
// ---------------------------------------------------------------------------

async function request<T>(http: AxiosInstance, method: 'get' | 'post' | 'put' | 'delete', path: string, body?: any, query?: Record<string, any>, timeoutMs?: number): Promise<T> {
  let response;
  try {
    response = await http.request({
      method,
      url: path,
      data: body,
      params: query,
      paramsSerializer: { indexes: null },
      ...(timeoutMs ? { timeout: timeoutMs } : {})
    });
  } catch (err) {
    const axErr = err as AxiosError;
    throw new BeSafeNetworkError(axErr.message || 'request failed');
  }

  if (response.status >= 200 && response.status < 300) {
    return response.data as T;
  }
  throw new BeSafeApiError(response.status, response.data, `${method.toUpperCase()} ${path}`);
}

const clean = (obj: Record<string, any> | undefined) => {
  if (!obj) return undefined;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) out[k] = v;
  }
  return out;
};

// ---------------------------------------------------------------------------
// Namespaces
// ---------------------------------------------------------------------------

class UsersNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /** Full safety profile: trust index, threat level, reputation, ban state, linked accounts. */
  get(userId: string): Promise<UserProfile> {
    return request<UserProfile>(this.http, 'get', `/users/${encodeURIComponent(userId)}`);
  }

  /** Lightweight boolean threat check — fast, safe for join gates at high frequency. */
  check(userId: string): Promise<QuickCheckResult> {
    return request<QuickCheckResult>(this.http, 'get', `/users/${encodeURIComponent(userId)}/check`);
  }

  /**
   * Batch threat check — up to 100 exact Discord/VRChat IDs in one round trip.
   * Built for member-list scanning; use get()/check() for fuzzy single lookups.
   */
  checkBatch(userIds: string[]): Promise<BatchCheckResponse> {
    return request<BatchCheckResponse>(this.http, 'post', '/users/check-batch', { userIds });
  }

  /**
   * Age verification status for a user — any key tier, including read-only.
   * `dob`/`age` are populated whenever a date of birth is on file;
   * `isVerified` tells you whether staff have confirmed it.
   */
  getVerification(userId: string): Promise<UserVerificationStatus> {
    return request<UserVerificationStatus>(this.http, 'get', `/users/${encodeURIComponent(userId)}/verification`);
  }

  /** Adjust a user's reputation score. Requires a read/write or admin key. */
  adjustReputation(userId: string, options: ReputationOptions): Promise<ReputationResponse> {
    return request<ReputationResponse>(this.http, 'post', `/users/${encodeURIComponent(userId)}/reputation`, clean(options as any));
  }
}

class BansNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Issue a global ban. Recorded instantly; cross-platform enforcement
   * is queued and processed in the background. Requires an admin key.
   */
  create(options: BanOptions): Promise<BanResponse> {
    return request<BanResponse>(this.http, 'post', '/bans', clean(options as any));
  }

  /** Lift a global ban (lifts the whole ban case when one exists). Requires an admin key. */
  lift(userId: string, reason?: string): Promise<BanResponse> {
    return request<BanResponse>(this.http, 'delete', `/bans/${encodeURIComponent(userId)}`, reason ? { reason } : undefined);
  }

  /**
   * Link additional Discord/VRChat accounts to a user's existing ban case.
   * Enforcement is queued per newly-linked account only — already-banned accounts
   * are never re-notified. Requires an admin key.
   */
  linkAccounts(userId: string, options: LinkAccountsOptions): Promise<LinkAccountsResponse> {
    return request<LinkAccountsResponse>(this.http, 'post', `/bans/${encodeURIComponent(userId)}/accounts`, clean(options as any));
  }
}

class ReportsNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /** Submit a safety report for moderator review. Requires a read/write or admin key. */
  submit(options: ReportOptions): Promise<ReportResponse> {
    return request<ReportResponse>(this.http, 'post', '/reports', clean(options as any));
  }
}

class AppealsNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /** Submit a ban appeal for administrative review. Requires a read/write or admin key. */
  submit(options: AppealOptions): Promise<AppealResponse> {
    return request<AppealResponse>(this.http, 'post', '/appeals', clean(options as any));
  }
}

class VerificationsNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Submit an age verification request (ID + face photo). Requires a read/write or admin key.
   * The user is emailed at `options.email` once staff approve or reject —
   * poll `get(requestId)` if you also need the decision programmatically.
   */
  submit(options: VerificationOptions): Promise<VerificationResponse> {
    return request<VerificationResponse>(this.http, 'post', '/verifications', clean(options as any));
  }

  /**
   * Check the status of a submitted verification request. Any key, including read-only.
   * `dob` is present only once approved — never for pending/rejected requests.
   */
  get(requestId: string): Promise<VerificationStatus> {
    return request<VerificationStatus>(this.http, 'get', `/verifications/${encodeURIComponent(requestId)}`);
  }
}

class WatchlistNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Dangerous persons watchlist feed. Optionally filter by severity and limit.
   * Pass `since` (the previous response's syncedAt) for incremental sync —
   * note removals never appear incrementally, so full-sync periodically.
   */
  list(options: { limit?: number; severity?: 'CRITICAL' | 'HIGH' | 'MEDIUM'; since?: string | Date } = {}): Promise<WatchlistResponse> {
    const query = clean({ ...options, since: options.since instanceof Date ? options.since.toISOString() : options.since } as any);
    return request<WatchlistResponse>(this.http, 'get', '/watchlist', undefined, query);
  }
}

class BanlistsNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /** Fetch a custom banlist with all entries (accepts ObjectId or exact name). */
  get(listId: string): Promise<Banlist> {
    return request<Banlist>(this.http, 'get', `/banlists/${encodeURIComponent(listId)}`);
  }

  /** Export all entries of a custom banlist as JSON array (pass 'csv' for raw CSV text). */
  export(listId: string, format: 'json' | 'csv' = 'json'): Promise<BanlistExportItem[] | string> {
    return request<BanlistExportItem[] | string>(this.http, 'get', `/banlists/${encodeURIComponent(listId)}/export`, undefined, { format });
  }

  /** Add a subject to a custom banlist. Requires an admin key. */
  addEntry(listId: string, entry: BanlistEntryOptions): Promise<BanlistEntryResponse> {
    return request<BanlistEntryResponse>(this.http, 'post', `/banlists/${encodeURIComponent(listId)}/entries`, clean(entry as any));
  }

  /** Remove a subject from a custom banlist by entry id or target id. Requires an admin key. */
  removeEntry(listId: string, targetId: string): Promise<{ success: boolean; deleted: boolean; targetId: string; enforcementQueued: boolean }> {
    return request(this.http, 'delete', `/banlists/${encodeURIComponent(listId)}/entries/${encodeURIComponent(targetId)}`);
  }
}

class GuildsNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /** Retrieve enforcement configuration of a connected guild node. */
  getSettings(guildId: string): Promise<GuildSettingsResponse> {
    return request<GuildSettingsResponse>(this.http, 'get', `/guilds/${encodeURIComponent(guildId)}/settings`);
  }

  /** Update guild node settings (allowlisted keys only). Requires an admin key. */
  updateSettings(guildId: string, settings: GuildSettings, name?: string): Promise<GuildSettingsResponse> {
    return request<GuildSettingsResponse>(this.http, 'put', `/guilds/${encodeURIComponent(guildId)}/settings`, clean({ settings, name } as any));
  }

  /** Re-enforce every globally banned subject into this guild (background). Requires an admin key. */
  syncBans(guildId: string): Promise<SyncBansResponse> {
    return request<SyncBansResponse>(this.http, 'post', `/guilds/${encodeURIComponent(guildId)}/sync-bans`);
  }
}

class ScamDomainsNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Submit scam/phishing domains to the network blocklist — up to 50 per call.
   * Entries propagate to every protected guild within ~60s. Requires a write or admin key.
   * Domains are normalized server-side (protocol/www/paths stripped); high-value
   * legitimate platform apexes are refuse-listed and come back in rejected.
   */
  submit(options: ScamDomainSubmitOptions): Promise<ScamDomainSubmitResponse> {
    return request<ScamDomainSubmitResponse>(this.http, 'post', '/scam-domains', clean(options as any));
  }

  /**
   * Check links against the network scam blocklist — exact or subdomain matches
   * count as blocked, mirroring enforcement. Pass links[] for per-entry verdicts
   * or text for free message scanning. Any key tier, including read-only.
   */
  check(options: ScamDomainCheckOptions): Promise<ScamDomainCheckResponse> {
    return request<ScamDomainCheckResponse>(this.http, 'post', '/scam-domains/check', clean(options as any));
  }
}

class KeysNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /** Apply for a Developer API key. No existing key required. */
  apply(application: KeyApplicationOptions): Promise<KeyApplicationResponse> {
    return request<KeyApplicationResponse>(this.http, 'post', '/keys/apply', clean(application as any));
  }

  /** Check application status by email or requestId. No key required. */
  status(query: { email?: string; requestId?: string }): Promise<KeyStatusResponse> {
    return request<KeyStatusResponse>(this.http, 'get', '/keys/status', undefined, clean(query as any));
  }
}

class EvidenceNamespace {
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Analyze a raw evidence dump with AI — premium keys only.
   *
   * Drop chat logs, moderator notes, drive links, profile links and freeform
   * text; get back a structured case file: every Discord/VRChat identifier
   * classified by role, a catalog of the evidence links, a plain-language ban
   * reason ready for `bans.create()`, and a completeness verdict listing what
   * information is still missing.
   *
   * Analysis is a paid AI inference over a large document — expect 10–90
   * seconds, hence the extended 120s timeout. Throws BeSafeApiError with
   * statusCode 403 when the key is not premium, or 503 when Gemini is not
   * configured on the network.
   */
  analyze(options: EvidenceAnalyzeOptions): Promise<EvidenceAnalyzeResponse> {
    return request<EvidenceAnalyzeResponse>(this.http, 'post', '/evidence/analyze', clean(options as any), undefined, 120_000);
  }
}

export default BeSafeClient;
