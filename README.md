# besafe.js

Official JavaScript/TypeScript client for the **BeSafe Network Developer API v2** — cross-platform safety intelligence and enforcement for Discord & VRChat communities.

## Installation

```bash
npm install besafe.js
```

## Getting an API key

Apply at [besafe-network.com/request-api-key](https://besafe-network.com/request-api-key) or programmatically (see below). Keys come in three scopes:

| Scope | Access |
|---|---|
| `read` | Safety intelligence: user profiles, threat checks, age-verification checks, lookup, watchlist, banlist reads, guild settings reads |
| `write` | Everything in `read`, plus community contributions: filing reports, submitting appeals, adjusting reputation, submitting age verifications |
| `admin` | Everything in `write`, plus enforcement: bans, unbans, banlist writes, guild management |

`read` and `write` keys are issued through the public application review. `admin` keys are **not** available through the application flow — they are issued directly by BeSafe staff from the admin dashboard.

## Quick start

```ts
import { BeSafeClient } from 'besafe.js';

const client = new BeSafeClient({
  apiKey: 'bs_your_key_here'
  // baseUrl: 'https://besafe-network.com'  // optional, this is the default
});

// Lightweight threat check — use this in join gates
const check = await client.users.check('123456789012345678');
if (check.isThreat) {
  console.log(`Threat detected: ${check.threatLevel} (${check.trustIndex})`);
}

// Full safety profile
const profile = await client.users.get('123456789012345678');
console.log(profile.ban?.isBanned, profile.reputation?.score);
```

## API overview

### Read endpoints (read + write keys)

```ts
await client.users.get(userId);              // full safety profile
await client.users.check(userId);            // lightweight threat check
await client.users.checkBatch(userIds);      // up to 100 IDs in one call — roster scans
await client.lookup(query);                  // cross-platform search
await client.watchlist.list({ limit: 50 });  // dangerous persons feed

// Incremental watchlist sync — pass the previous response's syncedAt back in.
// Removals are not represented in incremental results: run a full sync
// (no `since`) periodically to reconcile deletions.
const delta = await client.watchlist.list({ since: lastSyncedAt });
lastSyncedAt = delta.syncedAt;
await client.banlists.get(listId);           // custom banlist detail
await client.banlists.export(listId, 'csv'); // export as json array or csv text
await client.guilds.getSettings(guildId);    // guild node configuration

// Age checks — the read-tier verification primitive
const v = await client.users.getVerification(userId);  // { isVerified, dob, age, isAdult, verifiedAt }
await client.verifications.get(requestId);             // poll a submission's review status

// Scam-link checks — per-link verdicts or free message scanning.
// Exact host or any subdomain of a listed domain counts as blocked.
await client.scamDomains.check({ links: ['https://evil.com/x', 'discord.com'] });
await client.scamDomains.check({ text: messageContent });  // hosts extracted server-side
```

### Community write endpoints (write + admin keys)

```ts
// Reports & appeals (both return an accessToken for thread tracking)
await client.reports.submit({ targetUserId: '...', reason: '...', evidence: [...] });
await client.appeals.submit({ userId: '...', email: '...', reason: '...' });

// Scam-link blocklist submissions — propagate network-wide within ~60s, max 50 per call
await client.scamDomains.submit({
  domains: ['fake-steam-login.com', 'https://phish-example.net/claim'],
  reason: 'Phishing campaign'
});

// Reputation
await client.users.adjustReputation('123...', { delta: -5, reason: 'Spam' });
// or a single vouch/flag:
await client.users.adjustReputation('123...', { rating: -1, raterId: 'my-bot' });

// Age verification submission — the user is emailed once staff decide
await client.verifications.submit({
  userId: '...',
  idPhoto: base64,
  facePhoto: base64,
  dob: '1999-05-15',
  email: 'member@example.com',   // required — receives the outcome notification
  username: 'CoolMember'         // optional
});
```

### Enforcement endpoints (admin keys only)

These require a staff-issued `admin` key — a `write` key receives `403 requiredScope: "admin"`.
Enforcement is **asynchronous**: bans are recorded instantly and cross-platform enforcement (all linked Discord guilds + VRChat groups) is queued and processed in the background — responses return `enforcementQueued: true`.

```ts
// Global bans
await client.bans.create({
  userId: '888777666555444333',
  reason: 'Raid coordination',
  vrchatUserId: 'usr_a1b2c3d4-...',   // optional
  evidence: ['https://example.com/proof.png']
});
await client.bans.lift('888777666555444333', 'Appeal approved');

// Custom banlists
await client.banlists.addEntry('my-list', { type: 'discord', targetId: '...', reason: '...' });
await client.banlists.removeEntry('my-list', 'target-or-entry-id');

// Guild nodes
await client.guilds.updateSettings('guild-id', { autoBanEnabled: true, logChannelId: '...' });
await client.guilds.syncBans('guild-id');
```

### AI evidence analysis (premium keys)

Keys marked **premium** by BeSafe staff can drop entire raw evidence dumps — chat
logs, moderator notes, drive links, profile links — and receive a structured case
file: every Discord/VRChat identifier classified by role, a catalog of the evidence
links, a plain-language ban reason ready for `bans.create()`, and a completeness
verdict. A non-premium key receives `403`; `503` means Gemini is not configured on
the network. Expect 10–90 seconds per call (the SDK uses an extended timeout).

Evidence links are **opened server-side and indexed**: Google Drive folders are
listed, Google Docs/Sheets exported to text, individual Drive files downloaded,
web pages stripped to readable text, and images passed to the AI as visual input
it can actually read. Identifiers discovered *inside* opened documents validate
exactly like the dump itself. The `linkFetch` response field reports per-link
outcomes — private or expired links are surfaced honestly in `missingInfo` —
so share links publicly ("anyone with the link") for best results.

```ts
const result = await client.evidence.analyze({
  content: 'Mod report 12/28: user CoolDude (discord 123456789012345678) ...',  // up to 150k chars
  links: ['https://drive.google.com/drive/folders/1abc'],                      // optional, max 50
  context: 'Reported by two independent servers',                              // optional
  subjectHint: 'CoolDude',                                                     // optional
});

const a = result.analysis;
console.log(a.complete, a.missingInfo);      // is the case actionable? what is missing?
console.log(a.reason);                        // plain-language ban reason
console.log(a.primarySubject);                // { displayName, discordId, vrchatUserId }
console.log(a.discordAccounts, a.vrchatAccounts);  // every id, classified by role
console.log(a.evidence);                      // cataloged evidence links

// Straight into enforcement when staff approve:
if (a.complete && a.primarySubject.discordId) {
  await client.bans.create({
    userId: a.primarySubject.discordId,
    reason: a.reason,
    vrchatUserIds: a.vrchatAccounts.filter((v) => ['primary', 'alt'].includes(v.role)).map((v) => v.id),
    evidence: a.evidence.map((e) => e.url),
  });
}
```

### Applying for a key programmatically (no key required)

```ts
const application = await BeSafeClient.applyForKey({
  projectName: 'Guardian Bot',
  contactEmail: 'dev@example.com',
  intendedUse: 'Auto-moderation join gates for 40 servers',
  tier: 'read'
});

// Later, check status:
const status = await client.keys.status({ email: 'dev@example.com' });
// or: await client.keys.status({ requestId: application.requestId })
```

## Error handling

```ts
import { BeSafeApiError, BeSafeNetworkError } from 'besafe.js';

try {
  await client.users.get('123');
} catch (err) {
  if (err instanceof BeSafeApiError) {
    // Server responded with an error status
    console.error(err.statusCode, err.responseBody);
    // 401 = missing key, 403 = invalid/revoked key or insufficient scope
  } else if (err instanceof BeSafeNetworkError) {
    // Request never reached the API
    console.error('Network failure:', err.message);
  }
}
```

## Full type support

All request and response types are exported:

```ts
import type {
  UserProfile, QuickCheckResult, WatchlistEntry, Banlist,
  GuildSettings, BanOptions, KeyTier
} from 'besafe.js';
```

## Notes

- Node.js 16+ (axios-based, also works in bundlers for browser use — keep keys server-side!)
- Everywhere a VRChat user ID is accepted you may pass a full profile link (`https://vrchat.com/home/user/usr_...`) — the API resolves it to the bare `usr_` id automatically.
- **Never embed a write- or admin-scope key in client-side code.** Admin keys grant real enforcement power across the network.
- All key tiers are rate-limit free for legitimate use; abuse leads to revocation.
