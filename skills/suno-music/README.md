# Suno by Ace Data Cloud — skills.sh first run

Use Suno through the **Ace Data Cloud** API from an Agent Skills-compatible coding assistant. This Skill is maintained by Ace Data Cloud and uses your Ace service API key; it does not claim to be published by Suno. Install it independently; the account Skill and an MCP server are optional.

[简体中文](readme.zh-CN.md) · [skills.sh installation page](https://skills.sh/acedatacloud/skills/suno-music) · [current models and pricing](https://platform.acedata.cloud/models?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)

To generate a song with V6.1, set `model` to `chirp-v6.1`. Choose `chirp-v6.1-wild` for more variation in style and instrumentation.

## 1. Install this service only

Open the skills.sh page above and check the repository is **acedatacloud/skills**. In your project terminal:

```bash
npx --yes skills@1.7.2 add acedatacloud/skills --skill suno-music -a codex --yes
npx --yes skills@1.7.2 list
```

This example targets Codex; replace `codex` with your supported agent, such as `claude-code` or `cursor`. For Codex, the installed instructions are `.agents/skills/suno-music/SKILL.md`. Start a fresh session. Installation does not generate media or set up an API key. This is a Skill, not a model-provider dropdown or a new extension button.

For the released snapshot checked on 2026-10-18, use `https://github.com/AceDataCloud/Skills/tree/v2026.1017.279001` in place of `acedatacloud/skills`. That released snapshot predates these improved instructions; use the default branch after this PR is merged to receive them.

![Real skills.sh installation control](https://raw.githubusercontent.com/AceDataCloud/Skills/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/installation-page-20261017.jpg)

Actual account-Skill page captured on 2026-10-17, showing the same installation control. Use this service's slug above; the screenshot is not a suno-music installation or generation result. [Image sources and limits](https://github.com/AceDataCloud/Skills/blob/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/image-sources.json).

## 2. Register, sign in and get the correct API key

1. Open [Ace Data Cloud → Applications](https://platform.acedata.cloud/console/applications?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen); register and sign in if needed.
2. Open **General application**. If absent, choose **Initialize General Application**. Check **Suno** access, current balance and price before submitting anything.
3. Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. If **Allowed APIs** is enabled, include `/suno/audios` and `/suno/tasks`. Other actions in SKILL.md may need extra routes.
4. Copy only the key value. Do not include `Bearer ` or screenshot redaction characters. A `platform-...` management token is not the service key.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

This annotated Ace console screenshot locates the copy button; it is not a Suno generation result. See the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) and [current Suno pricing](https://platform.acedata.cloud/services/suno?tab=pricing).

## 3. Put the key in the assistant's execution environment

skills.sh does not store credentials. For a terminal-launched coding assistant, export the key in that terminal **before starting the assistant**, then start a new session:

```bash
export ACEDATACLOUD_API_TOKEN="your_api_key_here"
```

For an already running IDE, restart it from the configured environment or use that IDE's documented secret/environment settings. A Skill install does not load `.env` automatically. Never paste the key into a prompt, commit it, or print it in logs. OpenClaw has its own Gateway setup in SKILL.md; it is not required for skills.sh installation.

## 4. Submit once and inspect the result

Read [SKILL.md](SKILL.md) and its exact request shape first. Ask your assistant to use **Suno by Ace Data Cloud**, inspect the current price, and prepare a single audio request using `chirp-v6`. Approve the intended cost before it submits `/suno/audios`. Installation and a prepared request do not prove that generation ran.

Run the existing Quick Start only after the key and intended cost are correct. For an asynchronous response, save its task ID and query **that same ID** at `/suno/tasks`. Do not resubmit generation to check progress. Read the audio URL from the completed task result. A preview while pending is not a terminal result.

Synchronous request copied from this Skill's current Quick Start. **Billable: run only after confirming the service, price and intended request.** It has not been executed for this guide:

```bash
curl -X POST https://api.acedata.cloud/suno/audios \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"generate","model":"chirp-v6","prompt":"A song for Christmas"}'
```

```json
{
  "success": true,
  "task_id": "c409f30d-4b2f-4ad9-8ae7-f394e367713d",
  "data": [
    {
      "id": "15b56d7a-1ad1-4dc6-bc74-79b102caceeb",
      "title": "Room for One More Chair",
      "audio_url": "https://cdn.acedata2.cloud/suno/15b56d7a-1ad1-4dc6-bc74-79b102caceeb.mp3",
      "model": "chirp-v6",
      "state": "succeeded",
      "duration": 231.96
    },
    {
      "id": "555bf85a-907c-4573-b6f3-e816c04aabb9",
      "title": "Always Room for More",
      "audio_url": "https://cdn.acedata2.cloud/suno/555bf85a-907c-4573-b6f3-e816c04aabb9.mp3",
      "model": "chirp-v6",
      "state": "succeeded",
      "duration": 231.2
    }
  ]
}
```

Terminal response excerpt from the [public integration guide (简体中文)](https://platform.acedata.cloud/documents/suno-audios-integration), with other fields omitted. New calls return their own IDs and media; play the actual returned `data[].audio_url` and retain `data[].id` for follow-up processing.

If you explicitly choose async submission, follow [SKILL.md](SKILL.md#quick-start): query the original task until `finished_at` is set, then require `response.success=true` and read `response.data[].audio_url`. No media generation was performed for this tutorial. Check the request/task history for one intended charge; a completed media link alone does not prove the final bill.

## Optional dedicated credential

After the first run, choose **Manage Keys → Create** if you need separate API scope, a spending limit or expiry. Follow the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create); this is not required to use an existing General application key.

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
