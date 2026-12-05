# Authentication

AceDataCloud generation, chat, search, and other service APIs use an API key in
the `Authorization: Bearer <key>` header. A ClawHub login is only for installing
Skills; it is not an AceDataCloud API key.

## Get Your Token

1. Register an account if needed, then sign in at [AceDataCloud → Applications](https://platform.acedata.cloud/console/applications?utm_source=agent_skill&utm_medium=referral&utm_campaign=evergreen).
2. Open **General application**; if it is missing, choose **Initialize General Application**.
3. Click the copy button beside **API KEY** on the General application card,
   marked **1** below. Copy only the raw key value.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

See the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create)
and [current model pricing](https://platform.acedata.cloud/models). The
[repository README](../../README.md#first-run-with-clawhub-and-openclaw)
has a complete Suno first run.

## Setup

For OpenClaw, put this line in `~/.openclaw/.env` on the Gateway host:

```dotenv
ACEDATACLOUD_API_TOKEN=your_api_key_here
```

OpenClaw [loads that file](https://docs.openclaw.ai/help/faq/env-vars#how-does-openclaw-load-environment-variables)
even when the Gateway runs as a service. Restart the Gateway and start a fresh
session after editing it. Keep the file private (`chmod 600 ~/.openclaw/.env`).

For direct commands outside OpenClaw, export the key in that shell:

```bash
export ACEDATACLOUD_API_TOKEN="your_api_key_here"
```

If your agent uses a project `.env` file, follow that agent's documented loading
behavior. A plain `ACEDATACLOUD_API_TOKEN=...` line followed by `source .env`
sets a shell variable but does not export it to child processes. Do not assume
an agent will automatically source the file. Add `.env` to `.gitignore` and
never commit or paste keys into chat.

## Usage

```bash
curl -X POST https://api.acedata.cloud/<endpoint> \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ ... }'
```

## Token Types

| Type | Scope | Use Case |
|------|-------|----------|
| **Service API key** | One application/service | Use for one Skill when you want narrow access |
| **General application API key** | Services enabled for the account, subject to key restrictions | Use for multiple Skills |
| [**Platform-management token**](https://platform.acedata.cloud/console/platform-tokens?utm_source=agent_skill&utm_medium=referral&utm_campaign=evergreen) (`platform-...`) | Account-management API | Use with the `acedatacloud` management Skill, not generation/search |

## Trial-account concurrency

The read-only user flag `has_recharged` records a successful paid recharge or
administrator-added credits. Rewards, recharge-card redemption and transferred
credits do not count as paid recharge. Do not try to set this flag or infer it
from a positive application balance.

1. If the account has never completed a paid recharge or received
   administrator-added credits, run only one billable request at a time across
   **all API keys and services** for that account. Another request while one is
   executing returns HTTP 429 `too_many_requests`; do not rotate keys or switch
   services to bypass this limit.
2. Wait for the final result before the next billable submit, even after an
   asynchronous acceptance. Free task polling/query endpoints remain available.
   Realtime connection authentication does not occupy this ordinary-request slot
   and retains its existing per-turn billing flow.
3. A network disconnect or proxy timeout does not mean the task stopped. Query
   the original task or reconcile its usage record, not a replacement request.
   If no terminal result arrives for an extended period, contact support with
   the `trace_id` and task ID when available, never the key.

Accounts with a successful paid recharge or administrator-added credits are
exempt from this trial limit, not from balance checks, credential spending limits
or other service limits. The rule does not change which interfaces can be tried
or their pricing; charges still settle after execution using actual usage.

## Optional dedicated credential

After the first run, use **Manage Keys → Create** only if you need a separate
project credential with its own API scope, spending limit or expiry. Follow the
[detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create).
Credential creation is not required to use an existing General application key.
A General key covers services enabled for the account; a service-specific
application key covers that service. For a restricted key, **Allowed APIs** must
include every endpoint the workflow calls, including asynchronous task lookup.
Check the selected application's access, balance and current price before a
billable request. Free retrieval still requires a valid key and resource ownership.

## Gotchas

- A 401 usually means a missing, invalid, or expired key. Check that the Gateway
  actually received `ACEDATACLOUD_API_TOKEN`.
- A 403 can mean missing service access, an API allowlist restriction, or content
  moderation. Read the response before changing the key.
- Do not include `Bearer ` inside `ACEDATACLOUD_API_TOKEN`; the request header
  adds it. Do not place a `platform-...` token there.
- Query the same task ID when generation is pending; a second submit can incur
  a second charge.
