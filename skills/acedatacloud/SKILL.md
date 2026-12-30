---
name: acedatacloud
description: |
  Manage your AceDataCloud account through the management API
  (platform.acedata.cloud). Use when connecting scoped OAuth account access,
  or when the user wants to check their balance /
  remaining credits, look up API call (usage) records and spend, list or create
  or delete API keys (credentials), list subscribed services, list/create/pay
  recharge orders, manage personal gift-card batches in the console or via REST, manage platform tokens,
  view referral/affiliate earnings, manage article/video blog drafts, review threads and peer-reviewed publication via MCP / REST, or (admins) publish
  an announcement. Also covers the PUBLIC catalog & docs (no
  token needed): service detail & pricing, API list & OpenAPI specs, datasets,
  integrations, documentation navigation and search, and the model catalog with
  per-model credit pricing. This is the self-service "console" API — distinct
  from the data-generation APIs (image/video/music/search).
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
connections: [acedatacloud]
compatibility: Requires ACEDATACLOUD_PLATFORM_TOKEN (a platform or user token). Auto-injected when the AceDataCloud connector is installed; otherwise set it in .env. Optionally pair with mcp-acedatacloud for tool-use.
---

# AceDataCloud Platform Management

Programmatically manage your AceDataCloud account: balances, usage records, API
keys, services, orders, platform tokens, models, announcements and referral
earnings, and manage article/video drafts, review threads and peer-reviewed blog publication through MCP / REST — plus browse
the public catalog & docs (service pricing, API specs, datasets, integrations,
documentation search, model catalog) without a token.

This is the **management / console** API at `https://platform.acedata.cloud/api/v1`
— the same surface the web console uses. It is **different** from the
data-generation API at `api.acedata.cloud` (image / video / music / search generation).

## Setup — use a PLATFORM token, not a service token

The management API is authenticated with a **platform token** (or a logged-in
user token), **not** the per-service API token used for `api.acedata.cloud`.

1. Open [Account Token](https://platform.acedata.cloud/console/platform-tokens) and choose **Create → Custom permissions** (the default). Grant only what the script needs, such as `applications:read` for the balance example below. Select **All account permissions** only if the operation requires it. A personal token starts with `platform-` and has no scheduled expiry by default, but revocation or account-security changes can invalidate it. See the [account token guide](https://platform.acedata.cloud/documents/platform-token?lang=en) and [token procedures](#platform-tokens--get-platform-tokens) below.
2. Provide it one of two ways:
   - **Connector (recommended in studio / chat):** install the **AceDataCloud**
     connector at [studio.acedata.cloud/console/connectors](https://studio.acedata.cloud/console/connectors)
     and paste the token once — the runtime injects `ACEDATACLOUD_PLATFORM_TOKEN`
     into the sandbox automatically (this skill declares `connections: [acedatacloud]`).
   - **Local `.env`:**

```bash
ACEDATACLOUD_PLATFORM_TOKEN=platform-v1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

```bash
curl -H "authorization: Bearer $ACEDATACLOUD_PLATFORM_TOKEN" \
  "https://platform.acedata.cloud/api/v1/applications/?credential_metadata_only=1" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("count"))'
```

> A normal token only ever sees **its own** account data. A superuser token sees
> every user's data and is required for admin operations (announcements).

### OAuth account access

OAuth access tokens authorize account-resource access; they are not model API Keys. OAuth consent does not create a Key, subscribe to a service, or add balance. For a third-party account connection:

1. Register the app at `https://auth.acedata.cloud/user/oauth-apps`. Read `available_scopes` from the authenticated `GET https://auth.acedata.cloud/api/v1/oauth2/applications/`, not the broader Discovery `scopes_supported` list. Request only registered permissions the user has: e.g., `profile:read credentials:read`, adding `credentials:write` only for confirmed Key changes and `offline_access` only if refresh is needed. Old `profile`, `email`, `phone`, and `platform` scopes are not accepted aliases; use explicit current scopes such as `profile:read` and `email:read`. The `account` selector is reserved for the designated official account MCP, not a third-party all-permissions scope.
2. Open `https://auth.acedata.cloud/oauth2/authorize` with `response_type=code`, `client_id`, the exact registered `redirect_uri`, space-separated `scope`, a fresh random `state`, and S256 PKCE. Public clients must use S256, not `plain`; keep the verifier in the application's own session. Verify callback state before exchanging the single-use code (valid for 10 minutes). Use `POST https://auth.acedata.cloud/oauth2/token` with form fields `grant_type=authorization_code`, `client_id`, `redirect_uri`, `code`, and `code_verifier`. Confidential clients also send server-side `client_secret` (`client_secret_post`, not HTTP Basic); never put a secret in a browser page. Read the actual granted `scope` and `expires_in`; no `id_token` is returned.
3. With the OAuth Bearer token, read `GET https://auth.acedata.cloud/api/v1/users/me`, then use its real `id` in `GET https://platform.acedata.cloud/api/v1/credentials/?user_id=<id>&limit=100&offset=0` if granted `credentials:read`. Page with `offset`/`limit` and choose the intended application and credential by `id` rather than taking the first item. Treat `items[*].token` as nullable and sensitive. Do not extract a service key from list responses. Use a previously saved key in the caller’s private environment or a supported service-specific authorization. `user_id=me` is invalid. An empty list is not an authorization failure. Never display or log Keys, codes, tokens, or PKCE verifiers.
4. For a Studio website component using the current Studio account, configure the app ID and callback under Settings → Home → Website. Website and callback must share an HTTPS origin distinct from Studio; never configure a client secret. The page must implement `acedatacloud:oauth:ready`, `acedatacloud:oauth:init`, `acedatacloud:oauth:authorize`, and `acedatacloud:oauth:result`, validating the exact parent origin, parent window, and state; retain the verifier locally and exchange the returned code. This component requests `profile:read credentials:read`, not `offline_access` or blog permissions; each visitor must consent separately. It does not inject Studio's login token or a Key. Standard OAuth redirects do not require this message protocol or `embed=studio`/`embed_origin`; ordinary iframe first-login continuation has a known gap, so verify logged-out/expired sessions or use an independent page instead. On denial or `login_required`, restore a retryable connection state rather than looping authorization.
5. Refresh only if `offline_access` was granted, using the token endpoint with `grant_type=refresh_token` and the saved refresh token; retain the latest response. Refresh does not guarantee the old refresh token immediately becomes invalid. `POST https://auth.acedata.cloud/oauth2/revoke` with form field `token` currently returns HTTP 200 without immediate invalidation of issued JWTs. Clear your own saved connection state, but do not report that all tokens are revoked. Copied API Keys must be separately revoked or rotated in credential management.

Two-step verification is completed on Ace Data Cloud's authorization page using an authenticator code or one-time recovery code before the authorization code is issued. Applications must not request, save or forward authenticator secrets or recovery codes. Enabling, changing or disabling two-step verification, or recovering an account, may invalidate existing sessions, refresh tokens and related platform authorization tokens. On an invalid session or `invalid_grant`, restart user-visible authorization; do not loop with an old code or bypass verification. Ordinary model API Key authentication is unchanged; suspected compromise still requires separate Key review and revocation.

The bundled CLI does not register OAuth apps or perform the browser/PKCE exchange. For `invalid_scope`, check the app's registered scopes, delegation restrictions, and user permissions rather than broadening access. Verify denial, state mismatch, expired/consumed code, missing scopes, no Keys, network failures, token expiry, and iframe account changes before relying on a connection.

## CLI (preferred)

The skill ships [`scripts/acedatacloud.py`](scripts/acedatacloud.py) — a self-contained
CLI (stdlib only) for the most common operations.

For agent runs, set `ACEDATACLOUD_API_KEY_ONCE=true` in each shell that runs
the command. This local privacy mode requests metadata for application and
credential lists and masks secrets even with older servers. It rejects
`--reveal` and returns a console link instead of creating API keys or account
tokens. Never run legacy issuance from a model, shared terminal or transcript.
Use the script for account reads rather than printing raw REST responses.

```bash
export ACEDATACLOUD_API_KEY_ONCE=true
# $SKILL_DIR can point at another skill loaded this turn — anchor on our own
# script (re-run this at the top of every fresh-shell Bash block).
ADC="$SKILL_DIR/scripts/acedatacloud.py"; [ -f "$ADC" ] || ADC=$(find /tmp -maxdepth 8 -path '*/skills/*/scripts/acedatacloud.py' 2>/dev/null | head -1)
[ -f "$ADC" ] || { echo "acedatacloud script not found (SKILL_DIR=$SKILL_DIR)" >&2; exit 1; }

# Read
python3 $ADC balance                         # remaining credits per subscription
python3 $ADC services --search suno          # list/search subscribed services
python3 $ADC usage --days 7                   # recent API call records
python3 $ADC usage-summary --days 30          # spend aggregated by day + API
python3 $ADC keys                             # list API keys (credentials)
python3 $ADC orders --state Finished          # recharge orders
python3 $ADC tokens                           # platform tokens
python3 $ADC models                           # available chat models
python3 $ADC distributions                    # referral status + commission history

# Catalog & docs (PUBLIC — work without a token)
python3 $ADC get-service --service suno       # one service's detail
python3 $ADC pricing --service suno           # unit, free_amount and cost (dataset reference quotes when present)
python3 $ADC apis --service suno              # API endpoints for a service
python3 $ADC spec --path /suno/audios         # one API's OpenAPI definition + cost
python3 $ADC datasets                         # downloadable datasets
python3 $ADC integrations                     # third-party integrations
python3 $ADC docs-search --query "suno lyrics" --lang en   # full-text doc search
python3 $ADC docs-list --view navigation --tag development --json  # compact public index
python3 $ADC doc --id <document-uuid>         # one doc's full content
python3 $ADC model-catalog --modality chat    # rich model catalog + credit pricing
python3 $ADC model --model claude             # look up a model by id/name

# Safe write (require --yes to actually execute)
python3 $ADC create-key  --application <app-id> --name "ci"  # dry run
python3 $ADC delete-key  --id <credential-id> --yes
python3 $ADC create-order --application <app-id> --package <package-id> --yes
python3 $ADC pay-order   --id <order-id> --pay-way Stripe --yes
python3 $ADC create-token --scope usage:read  # dry run
python3 $ADC delete-token --id <token-id> --yes

# Admin (superuser token only)
python3 $ADC send-announcement --title "..." --content "..." --yes
```

Every command accepts `--json` for machine-readable output and `--token` to
override the env token. Without `--yes`, write commands print a dry-run preview
and exit without calling the API.

## Pagination

List endpoints return `{ "count": <total>, "items": [ ... ] }` and accept
`?limit=` and `?offset=`. (Note: some older docs say `results`; the live field
is **`items`**.)

## Endpoints reference

### Balance / subscriptions — `GET /applications/`

An *Application* is your subscription to one Service; its `remaining_amount` is
your balance in the returned `service.unit` (for example `Credit`, `Count` or `Token`), not necessarily USD.

```bash
curl -H "authorization: Bearer $ACEDATACLOUD_PLATFORM_TOKEN" \
  "https://platform.acedata.cloud/api/v1/applications/?limit=1"
```

```json
{
  "count": 3,
  "items": [
    {
      "id": "e9f625f2-cbd5-4254-8264-cfadbd180428",
      "service_id": "f2b646d8-3cfd-46ef-969a-1ea9eebde329",
      "remaining_amount": 100.9,
      "used_amount": 1.1,
      "paid": false,
      "scope": "Global",
      "allow_consume_global": true,
      "expired_at": null,
      "type": "Usage"
    }
  ]
}
```

Filters: `service_id`, `scope` (`Individual`/`Global`), `user_id` (superuser only).

Before reporting that a subscription is usable:

1. Run `balance --json` and check `disabled` and `expired_at` alongside `remaining_amount`; a positive balance alone is not an availability check. Check for null before comparing balances, and use the returned `service.unit` for thresholds.
2. Read `allow_overdraft` from the application list or detail. It is a read-only boolean, defaults to `false`, and requires separate administrator authorization; do not try to enable it through application create/update parameters. For `type="Usage"` with `allow_overdraft=true`, a low or negative balance alone does not block calls: normal usage charges continue. A negative balance is unsettled usage; recharge offsets it without resetting `used_amount`. Disabled applications, expiry and API credential limits still apply. A missing flag is not an overdraft grant; `Period` applications do not support overdraft.
3. An overdraft-enabled Usage application keeps charging its own balance even below zero; it does not switch to the global account due to insufficient balance. Otherwise, `allow_consume_global` controls fallback; any overdraft permission then belongs to the global Application actually charged, not the originating one.
4. For proxy services, paused balance synchronization or a synchronization timeout returns the last saved balance. Check the current service status in the console before reporting availability; a successful balance query does not prove the service is currently usable. Keep using the same platform token, balance endpoint and field names.

#### Concurrent requests and credit reservations

1. Trial accounts can submit concurrent requests without a paid recharge. Each request still has to pass balance, key spending-limit and endpoint rate-limit checks. For HTTP 429 `too_many_requests`, check the endpoint's rate limit and reduce request rate or concurrency; do not automatically retry a billable submit.
2. Usage-based requests that reserve Credits reduce the available balance while in flight. If the application cannot fund the reservation and global balance sharing applies, the platform tries the global balance. Check which application actually funded the request. At settlement, the platform returns any excess (or the full reservation on confirmed failure) to that application. If the actual charge is greater, it debits the difference from the same application, which can leave a negative balance.
3. Asynchronous acceptance, a disconnect or a proxy timeout does not establish failure. Query the original task and reconcile its usage record before considering a replacement. For a request that stays unsettled, contact support with its `trace_id`, never credentials. See the [balance sharing and reservation guide](https://platform.acedata.cloud/documents/platform-application-consume-global?lang=en).

#### Gifting application balances in the console

An account can create personal gifts if it has completed a paid recharge, received a direct administrator credit, redeemed an administrator-issued card (including older redemptions), or claimed a personal gift whose funding Ace verified at issuance. Opening trial credits and older personal gifts with unverified funding do not qualify the account on their own. Check gift eligibility separately from the available balance or the ability to submit API requests.

1. Open **Recharge Card Distribution** and choose **Create Gift Recharge Card**, or start from an eligible balance in **My Applications**. Use a Usage balance with no expiry or an eligible, active personal period package such as Coding Plan. Dataset and deployment applications are not eligible.
2. Use the console's transferable amount, not the total balance. Opening trial credits are used first for consumption and cannot be gifted. Unspent credits from older personal gifts with unverified funding also cannot be gifted. Before creating the batch, confirm the source, per-card amount and unit, quantity, intended recipients, and claim deadline. Creation deducts the full batch amount. The deadline is at most 30 days out and cannot exceed the source package's expiry for a period gift. A recipient claims at most one card per batch.
3. A period gift goes to the recipient's period package for the same service. It uses the source expiry recorded at issuance, not a new term starting at redemption. An active recipient keeps their existing balance and uses the combined credits until the later of the two expiry dates. A new or expired recipient gets only the gifted credits, valid until the recorded source expiry.
4. In **My Gifted Cards**, open the original batch. Use **Claim Records** in its details to check who claimed it, when, and how much was credited; this history remains available after a refill, closure, or expiry. If an active batch offers **Refill**, confirm the additional quantity and cost in the original application's unit before proceeding. A personal refill deducts from that same application's transferable balance and keeps the existing link, claim deadline, and recorded package expiry. Authorized issuers may also see batches they issued as administrators; do not treat those batches as application-funded.
5. Older personal gift links without verified funding are rechecked at claim time. If funding is insufficient, direct the owner to end the affected gift rather than creating a replacement or recharging automatically. Closing an application-funded batch returns only still-valid, unclaimed credits to the original application; expired package credits are not returned. Closing an administrator-issued batch stops unclaimed cards from being redeemed. Existing claims are not reversed. Use the console or the REST procedure below; the CLI does not manage gift batches.

#### Manage personal gifts via REST

Use the [platform gift-card guide](https://platform.acedata.cloud/documents/platform-gift-card?lang=en) for request details. Paths below are relative to `https://platform.acedata.cloud/api/v1`. For authenticated personal gift operations, use a signed-in session or your own [full-permission account token](https://platform.acedata.cloud/documents/platform-token?lang=en) as a Bearer token in a trusted environment. Do not give it to a third party. A service API key, a custom-permission personal token, an OAuth access token or a platform token derived from OAuth cannot check eligibility, manage batches, read claim records or claim a personal gift.

1. **Check what can be gifted.** `GET /recharge-cards/allocations/sources/` returns an array. Select the intended `application_id` and check `unit` and `max_amount`; a null `service` means General Credits. For a known application, `GET /applications/{application_id}/recharge-card-eligibility/` returns `eligible`, `max_amount` and `reason`; check `source_expires_at` for a period package. Use transferable quota, not `remaining_amount`. This check does not reserve quota or establish that the sender paid for it.
2. **Create only after confirmation.** Preview the source, total debit (`amount_per_card × quantity` in the source unit), recipient list and deadline. Treat omitting `allowed_user_ids` or sending `[]` as sharing with any eligible link holder; confirm that explicitly. Otherwise use up to 100 distinct recipient user UUIDs, excluding the sender. Use 1–100 cards, at least 0.001 per card (at most three decimals), no more than 10,000 in total, and an `idempotency_key` of 8–100 characters. After confirmation, `POST /recharge-cards/allocations/` with `Content-Type: application/json`. For one gift to a named recipient, replace the placeholders below with the confirmed values; `expires_at` must be a future timezone-aware ISO 8601 timestamp, at most 30 days out and no later than the source package's expiry.

   ```json
   {
     "application_id": "SOURCE_APPLICATION_UUID",
     "amount_per_card": "10.000",
     "quantity": 1,
     "allowed_user_ids": ["RECIPIENT_USER_UUID"],
     "expires_at": "CLAIM_DEADLINE_ISO_8601",
     "idempotency_key": "UNIQUE_KEY_FOR_THIS_BATCH"
   }
   ```

   HTTP 201 returns the batch `id` and `share_path`. Append `share_path` directly to `https://platform.acedata.cloud` (no `/api/v1`) and send it privately to the intended recipient. Do not log the link or its signature. After a timeout, retry the same application, key and payload, not a new batch. For `409 idempotency_conflict`, reconcile the original request before making changes; for `insufficient_transferable_balance`, refresh eligibility rather than recharging automatically.
3. **Claim from the recipient's account.** Prefer having the recipient sign in and claim from the original share link. For REST, take `{id}` and `{token}` from the last two segments of `share_path`. `GET /recharge-cards/allocations/{id}/{token}/` is an unauthenticated preview, not a receipt. After the recipient confirms, they can `POST /recharge-cards/allocations/{id}/{token}/claim/` with their own account token and no body. Read `application_id`, `amount`, `unit` and `redeemed_at`; for a period gift also check `entitlement_expires_at`, which is distinct from the claim deadline. A repeat claim by the same account returns its existing receipt.
4. **Verify the same batch as the sender.** `GET /recharge-cards/allocations/{id}/` shows `state`, `claimed` and `remaining`. Use `GET /recharge-cards/allocations/{id}/claims/?limit=20&offset=0` and page through `count` and `items` to match the recipient's `redeemed_by_user_id`, `amount` and `redeemed_at`. `remaining=0` does not prove receipt; the batch might be closed or expired. Neither a link nor a claim record proves payment.
5. **Manage unclaimed quota.** `GET /recharge-cards/allocations/?limit=20&offset=0` returns an array of the sender's batches. For an eligible personal batch (`can_refill`), confirm the additional debit before `POST /recharge-cards/allocations/{id}/refill/` with `quantity` (1–100) and a new UUID `request_id`; reuse both on retry. Refill keeps the existing link and deadline. After confirmation, `POST /recharge-cards/allocations/{id}/close/` with no body ends gifting and returns only still-valid unclaimed quota. On HTTP 429, wait for the rate-limit window to reset before retrying.
6. **Keep code redemption separate.** For a standalone recharge code, `POST /recharge-cards/redeem/` takes a JSON `code` and requires `recharge-cards:redeem` (including that scope when using OAuth). After the recipient confirms the target account, verify `order_id`, `application_id`, `amount` and `redeemed_at` from the response. Never submit a `share_path` or its signature as `code`, log a full code, or treat the redemption scope as permission to issue or claim a personal gift.

### Usage records — `GET /usage/apis/`

Per-request call records (status code, latency, credits deducted).

Filters: `api_id`, `application_id`, `status_code`, `created_at_from`,
`created_at_to`, `user_id` (superuser only).

```json
{
  "count": 128,
  "items": [
    {
      "id": "c124684b-7188-4c3e-ad53-3fba5150b944",
      "api": { "title": "Suno Audios Generation API" },
      "status_code": 200,
      "original_amount": 0.55,
      "deducted_amount": 0.55,
      "trace_id": "…",
      "elapsed": 12.3,
      "created_at": "2026-06-28T09:15:44Z"
    }
  ]
}
```

- **Spend aggregate** — `GET /usage/apis/aggregate/?created_at_from=&created_at_to=`
  → `{ "items": [{ "date", "api_id", "amount" }], "total": <credits>, "apis": { "<id>": { "title" } } }`
- **Status-code filter values** — `GET /usage/apis/status-codes/` → `{ "items": [200, 400, 502] }`
- **CSV export** — `GET /usage/apis/export/?created_at_from=&created_at_to=` (downloads `usages.csv`)

#### Retention-aware usage investigation

1. Keep list, aggregate and CSV export queries within the most recent 60 days; call records and billing summaries share this window. For the CLI, use `usage --days 7 --json` or `usage-summary --days 30 --json`. A time boundary older than 60 days returns HTTP 400; narrow the range rather than repeatedly retrying it.
2. Request and response bodies are retained for only 30 days. The list omits bodies even for newer records. If bodies are needed, use authenticated `GET /usage/apis/{id}` on the management host with the actual record ID; the CLI has no usage-detail command. Both list and detail omit internal routing details, even when detail includes customer request and response data. For records 30–60 days old, detail no longer returns `metadata.request` or `metadata.response`; do not treat their absence as a failed or free call.
3. For older records within the 60-day window, investigate using the returned trace, status, timestamps, model, usage and actual deducted amount. Body expiry does not change actual deductions, usage or aggregate statistics; model and effective-result summaries are retained before bodies expire. Do not invent missing bodies or infer the original payload from a summary.
4. If long-term body retention is required, arrange secure storage of authorized request/response bodies at call time. CSV exports and aggregate statistics do not extend the body-retention window.

### Services — `GET /services/`

```json
{ "count": 215, "items": [ { "id": "…", "alias": "suno", "title": "Suno 音乐生成",
  "unit": "Credit", "free_amount": 0.0, "applied_count": 121733,
  "packages": [ { "id": "…", "type": "Usage", "price": 13.0, "amount": 100.0 } ] } ] }
```

### API keys / credentials — `GET /credentials/`

```json
{ "count": 2, "items": [ { "id": "dae4899f-…", "name": "ci", "type": "Token",
  "token": null, "token_once": true, "token_part": "ab****9f", "limited_amount": null, "used_amount": 1.1,
  "host": null, "created_at": "2026-06-28T09:15:44Z" } ] }
```

- **Create** — `POST /credentials/` with `application_id` and optional restrictions. Use the platform-management token (OAuth requires `credentials:write`), not the service key. Save the returned `token` privately. Current list/detail responses can also contain plaintext tokens on legacy accounts. For compatibility, do not rely on that behavior or log those responses. Protected keys are shown only once at issuance. The `token_part` display hint cannot authorize any call. See the [API key guide](https://platform.acedata.cloud/documents/platform-credential-create?lang=en).
- **Delete** — `DELETE /credentials/{id}` → `204 No Content`
- Filters: `application_id`, `host`, `granted` (`true`/`false`), `user_id` (superuser).
- **Rotation** with `POST /credentials/{id}/rotate/` invalidates the previous key immediately. For a gradual change, create a replacement in the console, switch and verify callers, then revoke the old key. Never replay creation or rotation after a lost response.

#### Restrict a key by source IP

Set `allowed_ips` when issuing a dedicated key. Supply at most 100 IPv4 or IPv6 addresses or CIDR blocks. Omit it for an unrestricted new key; `[]` or `null` means no IP restriction. Entries must be valid addresses or networks (use the network address in a CIDR). This restriction is independent of **Allowed APIs**.

Check the actual public egress IP of the client, Gateway and any task poller before restricting the key. A request from a disallowed or unidentifiable source gets HTTP 403, including a free task query. If polling is denied, fix the poller's access and query the original task rather than resubmitting generation.

Use a private terminal. Preview the request first (repeat `--allowed-ip` for each entry; replace the documentation ranges with your actual egress):

```bash
python3 "$ADC" create-key --application YOUR_APPLICATION_ID --name ci \
  --allowed-ip 192.0.2.10 --allowed-ip 2001:db8::/32
```

After confirming the application and allowlist with the owner, hand off to [the console](https://platform.acedata.cloud/console/credentials). In a private human-operated terminal only, legacy mode with `--yes` prints the issued key. The CLI flag is for creation only.

### Orders (recharge) — `GET /orders/`

```json
{ "count": 12, "items": [ { "id": "17c10c9d-…", "application_id": "…",
  "package_id": "…", "description": "100 Credits", "price": 13.0,
  "state": "Finished", "pay_way": "Stripe", "pay_url": "<url>",
  "created_at": "2026-06-28T09:17:25Z" } ] }
```

- `state` ∈ `Pending` `Paid` `Finished` `Expired` `Failed` `Refunded`
- `pay_way` includes `WechatPay`, `AliPay`, `Stripe`, `X402`, `PayPal`, `Reward`, and `BankTransfer`; availability depends on the order and payment configuration.
- **Create** — `POST /orders/` `{ "application_id": "<app>", "package_id": "<package>" }`
- **Pay** — `POST /orders/{id}/pay/` `{ "pay_way": "Stripe" }` → returns the order with a `pay_url` to open
- **Refresh status** — `POST /orders/{id}/refresh/` (re-checks the PSP and updates `state`)
- Filters: `state`, `pay_way`, `created_at_from`, `created_at_to`, `user_id` (superuser).

#### Buy an exclusive Usage package

1. Read the owner's authenticated `GET /api/v1/applications/{application_id}`. Choose from its top-level `exclusive_packages`, not public `service.packages`. An empty array means no exclusive offer for that application. Only enabled offers for the specified owner's individual Usage application are eligible, not General Credits, Period applications or applications the user can only call with a granted key.
2. Check the package `id`, `amount`, `price` and `final_price` in the application detail and confirm the package, unit, final price and target application with the owner. Submit one `application_id` and the selected offer's `id` as `package_id` to `POST /api/v1/orders/` (the existing `create-order --application <app-id> --package <package-id>` command). Preview first, then add `--yes` after confirmation. Confirm payment separately and verify the same order's final state before reporting credited balance.
3. One exclusive package per order; no combined checkout, automatic recharge or Apple in-app purchase. No order or payment-method discount stacks with the exclusive price. Usage billing is unchanged. The owner may purchase again while the offer is enabled; don't automatically create a replacement order if it becomes unavailable or if the original submission times out. Disabling the offer leaves previously created orders and credited balance unchanged.

[Application detail](https://platform.acedata.cloud/documents/platform-application-detail?lang=en) · [Create an order](https://platform.acedata.cloud/documents/platform-order-create?lang=en)

#### Bank transfer

1. Authenticate as the order owner. Personal and business accounts can use `BankTransfer` without enterprise verification; anonymous requests cannot. Domestic CNY and international USD transfers both require an order of at least USD 300, subject to payment-channel configuration and package eligibility.
2. Read `GET /api/v1/orders/{order_id}/payment-options/` on the management host to check current transfer routes and minimum amounts. The CLI has no payment-options command; use authenticated REST rather than inventing a flag. Do not publish internal route/provider identifiers.
3. Confirm the order ID, amount and available route with the user before `pay-order --id <order-id> --pay-way BankTransfer --yes`. Use only the payment instructions returned for that order; the displayed CNY amount is authoritative, not a locally estimated conversion. A pay response is not proof that funds arrived: reread the order and verify its final state before reporting completion.

#### Invoice reversal and reapplication

1. Read the current invoice with authenticated `GET /api/v1/orders/{order_id}/invoice/`. The CLI has no invoice command.
2. An automatic red-invoice reversal submission leaves the invoice `Issued`; inspect `red_state` for progress. Submission is not completion. Do not reapply while confirmation, red-invoice issuance or archiving is pending.
3. Reapply only after successful red-invoice issuance and archiving change the original invoice to `Voided` and release the order's invoicing restriction. Failed or uncertain reversals require finance review; do not bypass the restriction. The original invoice remains in invoice history. Manually issued invoices must first be voided or reversed in the tax/invoicing system, then confirmed by finance in the platform.

#### X402 network selection

1. Read the current order or API payment challenge's `accepts` before selecting a network. Arbitrum One (`arbitrum` in official TypeScript/Python X402 clients, CAIP-2 `eip155:42161` on the wire) has opt-in code support, not guaranteed production availability. If it is absent from `accepts`, do not attempt payment on that chain; a page feature flag does not enable an unconfigured server network.
2. Arbitrum supports only `exact` payments with native USDC (6 decimals), not bridged USDC or `upto`. Use the returned asset, recipient and `accepts[].maxAmountRequired`; never hardcode an amount or invent payment parameters.
3. Confirm the wallet supports the target chain and has USDC on that chain. The same EVM address can have different balances on different networks; a Solana address is not an EVM USDC address. Obtain confirmation before signing or paying; network support does not authorize a charge.

#### X402 failure recovery

1. The initial HTTP 402 without `PAYMENT-SIGNATURE` is a payment challenge, not a failed payment. For signed-payment failures, read `extensions.acedatacloud.paymentError`; do not construct wallet signatures or recipient/asset addresses from guesses.
2. Reread the authenticated order list (`orders --json`) or `GET /api/v1/orders/{order_id}/`. `metadata.x402.last_error` and `metadata.x402.errors` retain the public `code`, `stage`, `retryable`, `charged` and `params`, with explanation in `reason` and time in `timestamp`. Preserve the specific code: `insufficient_token_balance` means insufficient USDC on the selected network; `invalid_signature` means an invalid payment signature. Do not replace either with generic `payment_failed` after rereading.
3. Only explicit `charged=false` means a pre-settlement refusal; a missing `charged` means unknown, not uncharged. Check payment evidence before spending again. Even if `retryable=true`, a `Failed` order cannot be retried in place: resolve the wallet problem and obtain confirmation before creating and paying a new order.
4. Share only the order ID and public error code with support. Never log or share full order metadata, `PAYMENT-SIGNATURE`, wallet signatures, authorization payloads or raw payment/RPC diagnostics.

#### X402 ACE buyback and burn proof

When the buyback policy is enabled, eligible Base mainnet Circle USDC and Solana mainnet USDC payments allocate 3% of the actual received amount to buy and burn ACE, with no extra wallet charge. Recharge is counted once; spending those Credits on APIs does not count again. Historical discounted orders and old-policy orders are not automatically backfilled. There is no fixed per-operation or daily USDC buyback cap; available funds, market quotes and chain confirmations can still delay completion.

1. Read authenticated `GET /api/v1/orders/{order_id}/` on the management host as the order owner and inspect `ace_burn`. The CLI only lists orders, not an order-detail or burn command; the order list and anonymous pay-link response do not include `ace_burn`. If it is absent or null, do not infer eligibility or fabricate proof.
2. Distinguish the payment receipt (`settlement_network`, `settlement_transaction`) from the asynchronous ACE execution (`execution_network`). Base payments retain their Base receipt; buying and burning ACE happens on Solana. A Base receipt is not a Solana burn transaction. Do not expose operator configuration or internal funding details.
3. Report verified burn completion only for `ace_burn.state=Completed`, using the `swap_signature` and `burn_signature` actually returned. `Pending`, `Processing` or `Review` is not proof of a burn, and the order's `Finished` state does not prove the burn completed. Base source finality can delay the burn without affecting already credited Credits. Reread the same order to check progress; do not repay or create another order to trigger a burn.

### Platform tokens — `GET /platform-tokens/`

1. **Choose only the needed scopes.** On the management host, `GET /api/v1/platform-tokens/scoped/` lists the grantable `scopes` for the signed-in account. Use a browser login or a full-permission account token with `platform-tokens:write` for scope discovery and issuance. An OAuth grant or its derived token cannot issue personal tokens. Read and write scopes are separate; for example, `orders:read` does not grant `orders:write`.
2. **Preview and create.** Pass one `--scope` per permission to `create-token`, for example `create-token --scope orders:read --scope usage:read`. In agent privacy mode, `--yes` directs the user to the console without issuing a token. Only a human in a private terminal may use the legacy path with `--yes`, which prints the new token. It sends `POST /platform-tokens/scoped/` with a nonempty `scopes` array. On HTTP 400, check the scope names and format; on 403, check whether the account can grant the requested scopes. Never retry against the full-permission endpoint in response to a scoped creation error.
3. **Verify effective permissions.** With the new token, `GET /api/v1/platform-tokens/me/` returns the account `id` and current `permissions`. These are the intersection of the selected scopes and the account's current permissions; account permission gains do not expand the token's scope. Resource ownership checks still apply. Custom-permission tokens cannot manage account tokens or personal gifts, use terminals, or call routes that do not declare a required permission.
4. **Manage or rotate.** With `platform-tokens:read`, use `GET /platform-tokens/` (the `user_id` filter is optional) or `GET /platform-tokens/{id}` for your own tokens. `scopes: null` indicates a token that inherits account permissions; an array lists the assigned scopes, not necessarily current permissions. There is no scope update operation. Create a replacement, switch the script, and confirm `DELETE /platform-tokens/{id}` (no trailing slash, requires `platform-tokens:write`); success is `204 No Content`.

The legacy `create-token` command **without `--scope`** sends `POST /platform-tokens/` and requests all account permissions when issued with a full-permission token. Use it only for an explicitly confirmed full-permission token in a trusted environment; do not pass scopes to that endpoint. Creation, list and detail can return plaintext tokens: do not log or share these responses. See the [account token guide](https://platform.acedata.cloud/documents/platform-token?lang=en).

### Models — `GET /models/`

OpenAI-style (no pagination): `{ "object": "list", "data": [ { "id": "gpt-4.1",
"label": "GPT-4.1", "owned_by": "openai", "type": "chat", "capabilities": ["vision"] } ] }`

### Catalog & docs (PUBLIC — no token required)

These work without auth (send the token if you have one; not required):

- **Service detail / pricing** — `GET /services/?id=<uuid>` → `items[0]` (full: `cost`, `unit`,
  `free_amount`, `title`). The `services/?alias=` filter is **ignored** server-side, so resolve an
  alias by paging `services/` and matching `alias` client-side. The `services/{id}/` detail route is broken (500).
- **APIs** — `GET /apis/?path=<path>` → exactly one item with its OpenAPI `definition` + `cost`.
  `apis/?service_id=` is **ignored** server-side; filter by `service_id` client-side. `apis/{id}/` is broken (500).
- **Datasets / integrations** — `GET /datasets/`, `GET /integrations/`.
- **Doc search** — `GET /search/?query=<text>&lang=<code>` → `{ results: [ { id, alias, title, type, snippet, url } ] }`.
  The param is **`query`** (not `keyword`).
- **Doc content** — `doc --id <document-uuid>` reads the matching item from the full list. For an already-known public alias or UUID, use `GET /documents/{id_or_alias}` **without a trailing slash**. Use `lang` for a language hint and check `content_locale` in the detail response.
- **Model catalog** — `GET /models/catalog/` → `{ rates, modalities, count, items:[{ id, name, provider,
  modality, unit, capabilities, pricing:{ input_credits, output_credits, official_* } }] }`. Filter client-side.

#### Browse public documentation without fetching article bodies

1. Run `python3 $ADC docs-list --view navigation --tag development --limit 100 --offset 0 --json` for a developer-doc index, or omit `--tag` for the entire catalog. This calls `GET /documents/?view=navigation`; no token is needed. Navigation is public-only and uses site pins followed by ascending rank; do not request `private=true` or `ordering=-rank` in this view.
2. Read `count` and `items` and advance `--offset` by the number of items returned until you have all matches or receive an empty page. Group by `parent_id` across pages, not by a nested `parent` object. A parent can be `null` if it is outside the filter. Check the region fields before presenting links. The list does not filter by alias or parent ID.
3. Fetch only the selected article via UUID or the public detail route above. Navigation omits `content` and full relationships; leave off `--view navigation` when you actually need the default full list, such as for content synchronization.

[Document list guide](https://platform.acedata.cloud/documents/platform-document-list?lang=en) · [Document detail guide](https://platform.acedata.cloud/documents/platform-document-detail?lang=en)

#### Check a billable request's reservation separately from its price

Use `spec --path <endpoint> --json` and inspect `cost` for the rule matching the planned request. Use its `reservation` for the preflight balance and key-limit check, and use `consumption` to estimate the charge separately. A reservation can be lower than the final deduction; it is not a spending cap. Do not assume the reservation on one model or action applies to another. To verify settled spend, check `deducted_amount` on the original usage record rather than submitting again.

#### Platform runtime config

1. Read public `GET https://platform.acedata.cloud/api/v1/config/` for the current request's `features` and `region`. No token is required; signed-in context can affect feature flags. The CLI has no config command; use REST rather than inventing a flag.
2. Read `region`, not `country`: it is a lowercase country/region code detected from the request IP, or `null` when unknown. The endpoint accepts no region override; do not send `country` or `region` query parameters. A frontend region selection stays local: prefer that selection for display, otherwise use the returned `region`. It does not override catalog visibility, access or server-side security.
3. Read only needed feature keys with safe defaults for missing keys, and do not share a long-lived config cache across users. Optional `features` query or `X-Feature-Overrides` header overrides apply only to client-overridable flags or superusers; they are not an access bypass. This response is not a source for branding, CDN, currency, language, support contacts or announcements.

```bash
curl --get https://platform.acedata.cloud/api/v1/config/ \
  -H "Accept: application/json"
```

#### Regional catalog discovery

1. Read the current public catalog from the caller's environment. Use `get-service --service <alias-or-uuid> --json` to inspect `available_regions`, `unavailable_regions`, the service's chat-only `chat_unavailable_regions` and image-only `image_unavailable_regions`. Use `apis --service <alias-or-uuid> --json`, `docs-list --view navigation --json` or `doc --id <document-uuid> --json` for API/document region fields. The `pricing` and `spec` summaries omit these fields. Empty region lists mean no explicit regional rule, not an access grant.
2. Visibility follows the requesting visitor's IP, not the display language or a `?country=` override. Mainland-China catalog views hide marked Claude services and chat APIs/documents. Mixed OpenAI, Gemini and Grok services hide their chat entries, but media visibility must be checked separately: OpenAI image generation/editing and companion guides are also hidden in mainland China. Do not hide the entire service based on `chat_unavailable_regions` or `image_unavailable_regions`; unrelated media entries retain their own rules. Raw REST/CLI results may still include marked rows; apply their region metadata when presenting choices rather than treating presence as visibility.
3. Respect the current public results when presenting catalog choices. Do not use a cached global list to advertise region-hidden chat or images, or treat a missing entry/404 as proof of retirement or revoked API access. This presentation filtering does not change API routing or billing; check actual account access, key restrictions and current pricing separately before a service call.

### Dataset reference pricing

1. Resolve the requested dataset's public service with `get-service --service <alias-or-uuid>` and read its current metadata. Contact-only datasets are catalog entries, not automatically downloadable purchases; a missing price does not mean free data.
2. Run `pricing --service <alias-or-uuid> --json`. For a Dataset, the CLI includes `pricing_mode` and `reference_quote` when present. The source fields are `metadata.pricing_mode` and `metadata.reference_quote` on the Service, not the Dataset's `price` or an API's `cost`.
3. If `pricing_mode="contact_only"` and the quote has `status="reference"`, present `min_amount`–`max_amount` with the supplied `currency` and quote `unit`. `CNY` amounts are yuan, not Credits or USD; `full_package` means the full package and `tb` means per TB. Equal bounds indicate a single reference amount. Do not apply the Credits-to-USD conversion or invent a quote when none is returned.
4. Treat a reference quote as indicative only: it does not create a purchase Package, guarantee delivery, or grant download or usage rights. Confirm the required version, scope, format, license and final price with support before proceeding; do not call `create-order` or `pay-order` based on a reference quote.

### Announcements — `GET /announcements/`

Public read: `{ "count": 20, "items": [ { "id", "title", "content",
"translation_key", "published", "publish_at", "rank", "tags", "is_read" } ] }`

**Admin only (superuser token):**

- **Publish** — `POST /announcements/admin/` `{ "title": "...", "content": "...", "rank": 5, "tags": ["product"], "published": true }`
  (`content` is Markdown; a zh-cn Translation row is created and other locales are auto-translated by a CronJob)
- **Edit / delete** — `PUT` / `DELETE /announcements/admin/{id}`
- **AI polish** — `POST /announcements/admin/polish/` `{ "title", "content" }`
- **AI translate** — `POST /announcements/admin/translate/` `{ "translation_key" }`

### Blog drafts, review submission and publication (MCP / REST)

Use `mcp-acedatacloud` with a platform token or the Studio OAuth connection. The bundled CLI does not implement blog commands; use the MCP tools and inspect their current input schemas rather than inventing CLI flags. Blog permissions can be delegated to non-admin accounts; check the available tools and scopes before writing.

| Permissions | Operations |
|-------------|------------|
| `blog:read` | List drafts and read full editing-source content |
| `blog:write` | Create, edit and delete unpublished drafts; submit or withdraw a pending review |
| `blog:read` + `blog:publish` | Approve or reject a submitted version, or withdraw approval before publication |
| `blog:write` + `blog:publish` | Publish or schedule an approved draft, unpublish, or delete a published post |

1. Confirm the intended article and source language (`zh-cn` or `en`). Use the current editorial categories: `product-updates`, `tech-sharing`, `product-recommendations`, or `industry-insights` (default `tech-sharing`). Read the current category list if a custom category is needed; do not guess a slug.
2. Save an unpublished draft with `acedatacloud_create_blog_draft`, or edit it with `acedatacloud_update_blog_post`. Read the full source with `acedatacloud_get_blog_draft`, including title, summary, body, category, cover, `content_type` and `video_url`, and retain its current `review_version` and `review_status`. Default `content_type="article"` requires a nonblank body and clears `video_url`. For `content_type="video"`, upload the intended video first and use its actual HTTPS `video_url`; the body may be blank, but title and summary remain required. Never fabricate a media URL. A cover requires HTTPS `cover_url` and nonblank `cover_alt`. If the discovered MCP schema lacks video fields, use `POST /api/v1/blogs/admin/` to create an unpublished draft or `PATCH /api/v1/blogs/admin/{id}/` to edit one after confirmation; do not invent MCP arguments or CLI flags.
3. Submit a `draft` or `rejected` article for review before seeking approval. With `blog:write`, send `POST /api/v1/blogs/admin/{id}/submit/` on the management host with `{"expected_version": CURRENT_REVIEW_VERSION}`; verify `review_status="pending"`. Legacy drafts without a creator must first be saved by an editor. Pending articles cannot be edited: withdraw the review request with `DELETE` to the same `/submit/` route and the current `expected_version`, verify `draft`, then edit and resubmit. Withdrawal of a pending review is distinct from withdrawal of approval.
4. A different authorized account must read the full pending draft (and watch the actual video for a video post) and approve that exact version with `acedatacloud_approve_blog_post`. The creator cannot approve their own draft. For REST approval, `POST /api/v1/blogs/admin/{id}/approval/` requires `expected_version` equal to the `review_version` just read. The reviewer may instead send `POST /api/v1/blogs/admin/{id}/reject/` with that `expected_version` and a nonblank `comment` (at most 2,000 characters), or omit `comment` if an unresolved root review thread already exists on the current version; verify `review_status="rejected"`. Read `review_comment`, revise and resubmit, checking the review threads below before another review. A 409 on submission, withdrawal, approval or rejection means the draft changed: refresh and reread the full draft before retrying. Do not impersonate a reviewer or switch credentials to bypass this separation.
5. Only after `review_status="approved"`, use `acedatacloud_publish_blog_post` from an authorized account: the publisher must not be the reviewer (the creator may publish after peer approval). For scheduling, provide a timezone-aware `publish_at`; omit it to publish now. Verify the returned state and time before reporting the post as publicly live.
6. Changes to reviewed public content (including title, body, category, tags, slug, cover, `content_type` or `video_url`) invalidate approval and advance `review_version`. Unpublish before editing a published post with `acedatacloud_unpublish_blog_post`, then submit and obtain fresh peer approval before republishing. Use `acedatacloud_withdraw_blog_approval` to revoke approval while unpublished; an approved article returns to `draft`.
7. Only when deletion is requested, preview and confirm the exact post before using `acedatacloud_delete_blog_post`. Deleting a published post requires `blog:write` and `blog:publish`. This soft-deletes the post and removes it from public and normal editing views; translations and review comments are retained. Verify it in the blog management **Deleted** filter (authenticated `GET /api/v1/blogs/admin/?status=deleted` with `blog:read`). Do not report a permanent purge or promise restoration.

#### Review threads (authenticated REST)

Review comments are private editorial feedback, not public blog comments. Use the management host and platform Bearer token. Listing requires `blog:read`; adding, replying and resolving require `blog:read` plus either `blog:write` or `blog:publish`.

1. Read the saved draft and `GET /api/v1/blogs/admin/{id}/comments/`. The response is a root-thread array with nested `replies`, anchors, `review_version` and resolution fields. Compare each thread's version to the current draft; historical feedback does not prove a selection still matches today's text.
2. After preview and confirmation, add a root comment with `POST /api/v1/blogs/admin/{id}/comments/`: send the current `expected_version`, a nonblank `body` of at most 2,000 characters, and `field="overall"` with no offsets or quote. For a text selection, use `field="title"`, `"summary"` or `"content"`, with `start_offset`, `end_offset` and the exact saved `quote`. Offsets count **UTF-16 code units**, not Python characters or UTF-8 bytes; start is inclusive, end exclusive, and the selection spans at most 2,000 code units. Never anchor to unsaved text. On 409, refresh the draft and recompute the selection; on a quote mismatch, reread the saved source rather than guessing offsets.
3. Reply to a root thread with `POST /api/v1/blogs/admin/{id}/comments/{comment_id}/replies/` and `{"body":"REVIEW_REPLY"}` (1–2,000 nonblank characters). Replies keep the root's review version; replying to a resolved thread reopens it. Use the root ID, not a reply ID.
4. Resolve or reopen a root thread with `PATCH /api/v1/blogs/admin/{id}/comments/{comment_id}/` and `{"resolved":true}` or `{"resolved":false}`. Replies and resolution do not require `expected_version`; reread the thread and confirm its ID and intended action before sending. Resolving feedback does not approve or publish the draft; retain the peer-review workflow above.

All blog writes require a preview and explicit user confirmation: without `confirm=true`, MCP tools only return a dry-run preview. The REST review routes above execute immediately and have no dry-run flag: preview the method, article ID and body locally and obtain confirmation before sending them with the platform Bearer token. Prefer a matching MCP tool if its discovered schema supports the operation; do not invent submission/rejection tool names or CLI flags. Confirm the article, version and publication time before executing; a successful preview is not evidence of a saved, submitted, approved or published post. If the required operation or permission is unavailable, stop and request the appropriate authorization.

## Write-operation safety

Creating/deleting keys, creating/paying orders, deleting platform tokens, and
publishing announcements or blogs are **irreversible, money-related or publicly visible**. Always:

1. Confirm the exact target (`application_id`, `order_id`, `credential_id`) with
   the user before executing.
2. With the CLI, writes are dry-run unless `--yes` is passed.
3. Never print a full `token` value into shared logs — it grants account access.

## Gotchas

- Use the **platform token** (`ACEDATACLOUD_PLATFORM_TOKEN`), not the
  `api.acedata.cloud` service token — the latter returns 401 here.
- Read `service.unit` before interpreting `remaining_amount` / `used_amount` / `amount`; they are not automatically USD.
  For Credit-based services, convert with a service's USD package: `USD = Credits × (package.price / package.amount)`.
- Store newly issued secrets privately. The API can also return plaintext in list or detail responses; never log those responses.
- Credential "rotate" is delete + recreate; there is no in-place rotate endpoint.
- Announcement endpoints under `/admin/` require a **superuser** token; a normal
  token gets `403`.

> **MCP:** `pip install mcp-acedatacloud` | Hosted: `https://mcp.acedata.cloud/mcp` | See [all MCP servers](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/mcp-servers.md). The MCP exposes these as tools (`acedatacloud_get_balance`, `acedatacloud_list_usage`, `acedatacloud_get_pricing`, `acedatacloud_search_docs`, `acedatacloud_get_api_spec`, `acedatacloud_create_credential`, …) with the same write-confirmation guard.
