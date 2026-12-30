# Seedance by Ace Data Cloud — skills.sh first run

Use Seedance through the **Ace Data Cloud** API from an Agent Skills-compatible coding assistant. This Skill is maintained by Ace Data Cloud and uses your Ace service API key; it does not claim to be published by Seedance. Install it independently; the account Skill and an MCP server are optional.

[简体中文](readme.zh-CN.md) · [skills.sh installation page](https://skills.sh/acedatacloud/skills/seedance-video) · [current models and pricing](https://platform.acedata.cloud/models?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)

## 1. Install this service only

Open the skills.sh page above and check the repository is **acedatacloud/skills**. In your project terminal:

```bash
npx --yes skills@1.7.2 add acedatacloud/skills --skill seedance-video -a codex --yes
npx --yes skills@1.7.2 list
```

This example targets Codex; replace `codex` with your supported agent, such as `claude-code` or `cursor`. For Codex, the installed instructions are `.agents/skills/seedance-video/SKILL.md`. Start a fresh session. Installation does not generate media or set up an API key. This is a Skill, not a model-provider dropdown or a new extension button.

For the released snapshot checked on 2026-10-18, use `https://github.com/AceDataCloud/Skills/tree/v2026.1017.279001` in place of `acedatacloud/skills`. That released snapshot predates these improved instructions; use the default branch after this PR is merged to receive them.

![Real skills.sh installation control](https://raw.githubusercontent.com/AceDataCloud/Skills/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/installation-page-20261017.jpg)

Actual account-Skill page captured on 2026-10-17, showing the same installation control. Use this service's slug above; the screenshot is not a seedance-video installation or generation result. [Image sources and limits](https://github.com/AceDataCloud/Skills/blob/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/image-sources.json).

## 2. Register, sign in and get the correct API key

1. Open [Ace Data Cloud → Applications](https://platform.acedata.cloud/console/applications?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen); register and sign in if needed.
2. Open **General application**. If absent, choose **Initialize General Application**. Check **Seedance** access, current balance and price before submitting anything.
3. Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. Copy only the key value without `Bearer ` or redaction characters. A `platform-...` management token is not the service key.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[Detailed API key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current Seedance pricing](https://platform.acedata.cloud/services/seedance?tab=pricing) · [API guide (简体中文)](https://platform.acedata.cloud/documents/seedance-videos-integration)

## 3. Put the key in the assistant's execution environment

skills.sh does not store credentials. For a terminal-launched coding assistant, export the key in that terminal **before starting the assistant**, then start a new session:

```bash
export ACEDATACLOUD_API_TOKEN="your_api_key_here"
```

For an already running IDE, restart it from the configured environment or use that IDE's documented secret/environment settings. A Skill install does not load `.env` automatically. Never paste the key into a prompt, commit it, or print it in logs. OpenClaw has its own Gateway setup in SKILL.md; it is not required for skills.sh installation.

## 4. Submit once and inspect the result

Read [SKILL.md](SKILL.md) and its exact request shape first. Ask your assistant to use **Seedance by Ace Data Cloud**, inspect the current price, and prepare a single video request using `doubao-seedance-2-0-fast-260128`. Approve the intended cost before it submits `/seedance/videos`. Installation and a prepared request do not prove that generation ran.

Run the existing Quick Start only after the key and intended cost are correct. For an asynchronous response, save its task ID and query **that same ID** at `/seedance/tasks`. Do not resubmit generation to check progress. Wait for the terminal `succeeded` result and use its returned video URL.

Synchronous Quick Start from the [API guide (简体中文)](https://platform.acedata.cloud/documents/seedance-videos-integration). **Billable: run only after confirming the service, price and intended request.** It has not been executed for this guide:

```bash
curl -X POST https://api.acedata.cloud/seedance/videos \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "model": "doubao-seedance-2-0-fast-260128",
    "content": [{"type": "text", "text": "A white ceramic coffee mug on a glossy marble countertop with soft morning window light. The camera slowly orbits 360 degrees around the mug, steam gently rising."}],
    "resolution": "720p",
    "ratio": "16:9",
    "duration": 5
  }'
```

```json
{
  "success": true,
  "task_id": "9777f36b-4f44-47ff-962d-45cd2f7aeaa8",
  "trace_id": "ce5da2ca-6695-4459-9d2c-2ef9f86db752",
  "data": {
    "status": "succeeded",
    "model": "doubao-seedance-2-0-fast-260128",
    "duration": 5,
    "resolution": "720p",
    "ratio": "16:9",
    "video_url": "https://cdn.acedata.cloud/assets/examples/seedance/036f24ed-a9b1-49b3-92c4-30049a3bc152-102bf9f98e35.mp4"
  }
}
```

This is a source-guide response excerpt, not proof of a run here. Open your returned `data.video_url` and retain the top-level `task_id`. For pending results or timeouts, follow **Async recovery** in SKILL.md with that same ID, not another generation request. Check the original request/task history for one intended charge.

## Optional dedicated credential and restrictions

After the first run, use **Manage Keys → Create** only if a separate scope, spending limit or expiry is needed; follow the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create). With **Allowed APIs**, include `/seedance/videos` and `/seedance/tasks`; advanced actions may need other routes.

## Troubleshooting

| Symptom | What to check |
|---|---|
| 401 | Full service key, no `Bearer ` inside its value, available to the actual assistant process. |
| 403 | Service access, expiry and Allowed APIs; read the error because moderation can also return 403. |
| 400 | Exact model ID and request shape in SKILL.md; do not silently substitute a model. |
| 429 | Wait and reduce concurrency; do not automatically retry a paid submit. |
| Pending / timeout / 5xx | Read the same task or request history before considering a new submit. |
| Media URL unavailable | Confirm terminal success and use the actual returned URL; share only task/trace ID with support. |

Support: [dev@acedata.cloud](mailto:dev@acedata.cloud). Source: [AceDataCloud/Skills](https://github.com/AceDataCloud/Skills). skills.sh installation counters are not unique users or revenue. Source links use the three supported UTM fields for this skills.sh guide; they do not prove a registration or payment.
