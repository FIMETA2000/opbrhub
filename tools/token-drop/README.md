# OPBRBase: protected token drop service

**Unactivated backend.** Nothing is deployed by these files. The frontend must not show the live feature until an authorized Worker endpoint and the Firestore rule fragment are both active. Do not emulate a live reward in browser storage, trust a browser-generated roll, or put the worker credential in frontend code.

The public `opbr-token-roster.json` is a mapping of canonical character IDs to eligible token slugs. It carries eligibility only; it never carries winning states. The server chooses one unbiased random integer in 0–19 per accepted attempt, and only on a win chooses one eligible type and one display placement. A private Firestore state document per account enforces 90 seconds between attempts, one attempt per character per rolling 72 hours, and 30 attempts total per account per UTC date. Optimistic Firestore compare-and-swap commits make concurrent requests serialize. A win has one random, non-reusable challenge valid for 72 hours from the accepted attempt. Unclaimed wins are stored per character and can coexist. Refresh can recover the existing win with a read-only request, or with a repeated start on the same character; neither operation rerolls nor resets its expiry. With 30 attempts per UTC date and a rolling 72-hour window, at most 120 records need to be retained in active state. Claims validate the authenticated account, challenge, exact display placement and character, then credit at most once. The last 24 claims are kept for idempotent response recovery; older retries never add balance.

## Client contract

Use Firebase ID token as `Authorization: Bearer <id token>`, `Content-Type: application/json` for POST and no cookies. The Worker permits the two OPBRBase Firebase Hosting origins only. HTTP 200 for game statuses; malformed/auth/rate-limit/backend failures have explicit HTTP statuses.

- `POST /start` with `{"characterId":293}`. `{status:"miss"}`; `{status:"used",reason:"character_daily"|"account_daily",retryAt}`; `{status:"cooldown",retryAt}`; or `{status:"found",characterId:"293",challenge,expiresAt,placement,token}`. IDs in responses are canonical strings, and times are ISO UTC. Allowed placements: `skills, traits, support, medals, reviews, overview`.
- `POST /claim` with `{characterId, placement, challenge}`: `{status:"claimed",token,balances}` or `{status:"expired"|"invalid_claim"}`. A retry with the same successful challenge returns current balances without a second credit.
- `GET /restore?characterId=293`: same `found` payload as start for that character if an unclaimed challenge is still valid, or `{status:"none"}`. Requires authentication, does not create an attempt or modify storage. Restore only when resuming an indicated pending win, not on every browsing session. The existing status reason `character_daily` is retained for compatibility but its `retryAt` now reflects 72 hours since the accepted attempt.

- `GET /balance`: `{balances:{"token-slug":count},owned:["item-id"],shopOwned:["item-id"],gemSpent:90}` for the authenticated account only. Zero-balance entries are omitted.
- `POST /buy` with `{"itemId":"halloween-pumpkin-plaza"}`: `{status:"purchased"|"owned"|"insufficient",itemId,balances,owned,shopOwned}`. The Worker has six fixed Halloween profile background IDs, all at one Halloween token each. Each belongs to the purchasing account once, no transfers or refunds. The balance debit and ownership are one CAS write. No client-supplied price, token, user ID or ownership is trusted.

The gem items use the same `POST /buy`: `gem-prism-drift` costs 90 gems; `gem-dressrosa-tyrant` and `gem-soul-king` cost 50 gems each. The Worker sums immutable gem awards with the requesting player's validated Firebase ID token (existing own-wallet permission). Spend and entitlement then commit in the same private state CAS. The gem response adds `gemSpent` and `gemAvailable`; clients showing gross awards must subtract the trusted `gemSpent` returned by `GET /balance`. The writer identity does not need access to players' reward collections.

The account document's top-level `shopOwned` is a list of purchased IDs for Firestore profile-equipment rules to check without reading JSON in Rules. The list is mirrored in the state JSON within the same write. Existing accounts without ownership fields start with none. Only the worker may modify either field; profile gating must also reject absent ownership. This feature stays unactivated until Worker, Rules and client configuration are verified together.

The three actions that reveal an attempt are an honest UX requirement, **not a verified server signal**. Direct API calls still cannot reroll, exceed the account limits, choose the outcome/type/placement, or credit themselves. The placement is display locality, not a score or game rank.

## Free-only deployment prerequisites

1. An authorized Cloudflare account on **Workers Free**. No Cloudflare account access was verified and no sign-up or payment was performed. Cloud Functions for Firebase cannot deploy on Spark. GitHub Actions is for scheduled jobs and not a synchronous HTTP endpoint; a suspended desktop/cloud dev environment is not a guaranteed always-on host.
2. A dedicated Firebase Authentication service user with a unique strong password, participating as a regular non-anonymous account. Use an authorized operator to set **only** `/token_runtime/writer` to `{uid: writerUid}` through Firebase administrative tooling. This one purpose-specific role grants no regular community, gem or profile access. Follow the existing Firebase account process without logging the refresh token.
3. Merge the narrow rules snippet `firestore.fragment.rules` inside the main `match /databases/{db}/documents` scope. Confirm no other wildcard write rule covers these collections. The browser has no direct access, and only the configured service user can get/create/update (cannot list or delete) token state.
4. Copy `wrangler.example.toml` to a local (uncommitted) Wrangler config, fill the public project key and service UID. Add the refresh token only as the encrypted Worker secret `OPBR_TOKEN_WRITER_REFRESH_TOKEN`. Do not use an admin credential. Both Worker rate-limit bindings are required (Cloudflare approximate per-location spike guards; Firestore remains authoritative for user quotas).
5. Test in an authorized Worker staging environment and configure the main application's endpoint only after forwarding/auth/rate limiting/claim tests pass. Keep the mirror off. Limit rollout to Firestore Spark resource budgets; a no-cost plan can reject traffic at quota. No scheduled polling, analytics, D1/KV, or billing change is required by this design. Revocation: disable the Worker and revoke the dedicated Auth account's refresh tokens.

[Firebase Functions deployment requirement](https://firebase.google.com/docs/functions/get-started)
· [Firestore quotas](https://firebase.google.com/docs/firestore/quotas)
· [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/)
· [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
· [Worker rate limiting bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

## Tests

`node tools/token-drop/check.mjs` exercises exact roll boundaries, rolling character and UTC account budgets, read-only restoration, simultaneous pending wins, bounded storage, expiry, challenge validation, concurrency, CORS/private balance, and Firebase ID verification. Optional local emulator: merge the snippet into a temporary rules file (no deployment), start Auth/Firestore emulators for project `demo-token-drop` on `127.0.0.1`, and run `node tools/token-drop/check.mjs --emulator` with the emulator variables set. The emulator setup uses a permissive **local-only** admin fixture to seed the writer role and verifies ordinary users cannot write the ledger.
