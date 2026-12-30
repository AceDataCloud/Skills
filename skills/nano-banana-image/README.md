# Nano Banana by Ace Data Cloud — skills.sh first run

Use Nano Banana through the **Ace Data Cloud** API from an Agent Skills-compatible coding assistant. This Skill is maintained by Ace Data Cloud and uses your Ace service API key; it does not claim to be published by Nano Banana. Install it independently; the account Skill and an MCP server are optional.

[简体中文](readme.zh-CN.md) · [skills.sh installation page](https://skills.sh/acedatacloud/skills/nano-banana-image) · [current models and pricing](https://platform.acedata.cloud/models?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)

## 1. Install this service only

Open the skills.sh page above and check the repository is **acedatacloud/skills**. In your project terminal:

```bash
npx --yes skills@1.7.2 add acedatacloud/skills --skill nano-banana-image -a codex --yes
npx --yes skills@1.7.2 list
```

This example targets Codex; replace `codex` with your supported agent, such as `claude-code` or `cursor`. For Codex, the installed instructions are `.agents/skills/nano-banana-image/SKILL.md`. Start a fresh session. Installation does not generate media or set up an API key. This is a Skill, not a model-provider dropdown or a new extension button.

For the released snapshot checked on 2026-10-18, use `https://github.com/AceDataCloud/Skills/tree/v2026.1017.279001` in place of `acedatacloud/skills`. That released snapshot predates these improved instructions; use the default branch after this PR is merged to receive them.

![Real skills.sh installation control](https://raw.githubusercontent.com/AceDataCloud/Skills/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/installation-page-20261017.jpg)

Actual account-Skill page captured on 2026-10-17, showing the same installation control. Use this service's slug above; the screenshot is not a nano-banana-image installation or generation result. [Image sources and limits](https://github.com/AceDataCloud/Skills/blob/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/image-sources.json).

## 2. Register, sign in and get the correct API key

1. Open [Ace Data Cloud → Applications](https://platform.acedata.cloud/console/applications?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen); register and sign in if needed.
2. Open **General application**. If absent, choose **Initialize General Application**. Check **Nano Banana** access, current balance and price before submitting anything.
3. Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. If **Allowed APIs** is enabled, include `/nano-banana/images` and `/nano-banana/tasks`.
4. Copy only the key value. Do not include `Bearer ` or screenshot redaction characters. A `platform-...` management token is not the service key.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current Nano Banana pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing)

## 3. Put the key in the assistant's execution environment

skills.sh does not store credentials. For a terminal-launched coding assistant, export the key in that terminal **before starting the assistant**, then start a new session:

```bash
export ACEDATACLOUD_API_TOKEN="your_api_key_here"
```

For an already running IDE, restart it from the configured environment or use that IDE's documented secret/environment settings. A Skill install does not load `.env` automatically. Never paste the key into a prompt, commit it, or print it in logs. OpenClaw has its own Gateway setup in SKILL.md; it is not required for skills.sh installation.

## 4. Submit once and inspect the result

Read [SKILL.md](SKILL.md) and check [current Nano Banana pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing). Approve one billable image before submitting. The synchronous Pro request and matching response excerpt below come from the Backend [integration guide (简体中文)](https://platform.acedata.cloud/documents/nano-banana-images-integration?lang=zh-CN); no generation was performed for this tutorial. The source has no Nano Banana 3 response example, so it is not relabeled as one.

```bash
curl -X POST https://api.acedata.cloud/nano-banana/images \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"generate","model":"nano-banana-pro","prompt":"A photorealistic close-up portrait of an elderly Japanese ceramicist with deep, sun-etched wrinkles and a warm, knowing smile. He is carefully inspecting a freshly glazed tea bowl. The setting is his rustic, sun-drenched workshop. The scene is illuminated by soft, golden hour light streaming through a window, highlighting the fine texture of the clay. Captured with an 85mm portrait lens, resulting in a soft, blurred background (bokeh). The overall mood is serene and masterful. Vertical portrait orientation.","count":1}'
```

```json
{
  "success": true,
  "task_id": "70e6931b-6e34-43db-9e36-8765e2809d04",
  "trace_id": "60df8d38-f265-4986-aec7-75c9220bced2",
  "data": [
    {
      "image_url": "https://cdn.acedata.cloud/assets/examples/nanobanana/1d0160b4-93f9-4229-8926-ea9ef0bed336-34b3dc2195e8.png"
    }
  ]
}
```

Open your actual returned `data[].image_url`; this excerpt omits the echoed `prompt`. New calls return their own IDs and images. Keep `task_id` and `trace_id`. For asynchronous submission or an interrupted connection, follow [the same-task completion procedure](SKILL.md#retrieve-the-same-task-to-completion) at `/nano-banana/tasks`. Missing/empty `finished_at` is pending, even with a preview URL; require a nonempty `finished_at` and `response.success=true` before returning `response.data[].image_url`. Do not resubmit generation to check progress. Check the original request's usage record for the final charge.

## Advanced: Nano Banana 3

Explicitly select `model:"nano-banana-3"` on `/nano-banana/images` for text-to-image or reference-image editing. Both support 1K, 2K, 4K and 8K; long ratios include `1:4`, `4:1`, `1:8` and `8:1`. Ratio availability is model-dependent; for any Nano Banana model, omit `aspect_ratio` when editing to let the model use input-image framing. `resolution` selects a tier independently, not guaranteed final pixel dimensions. Explicit `auto` follows recognized prompt layout instructions; without them, edits use reference-image framing (also for sharpness-only or “2K” prompts). An explicit ratio reframes and may redraw the image. See the complete [generation and editing procedures](SKILL.md#3-nano-banana-3-generation-and-editing).

Nano Banana 3 costs 0.28 Credits per successful image at 1K/2K, 0.44 at 4K and 0.71 at 8K. Request `count` 1–4 (default 1); partial success bills only returned images. Check live pricing before a paid request. There is no `nano-banana-3:official` variant, and native availability does not establish OpenAI-compatible image-route support. Keep this endpoint's schema separate from the OpenAI-compatible image schema. [Public API document](https://platform.acedata.cloud/documents/nano-banana-images)

For a transparent PNG, use `background:"transparent"` with `nano-banana-3`. To split an authorized reference image into aligned raster layers, use `action:"edit"`, a prompt, `image_urls`, `layers:true` and `count:1`; omit `background` or use `auto`/`opaque`, not `transparent`. On terminal success, stack `data[].image_url` in ascending `z_index`: 0 is the opaque base, followed by transparent foreground PNGs on the same canvas. One successful layer group is billed once at the selected resolution, not per returned layer. See [transparent-background and layer procedures](SKILL.md#4-nano-banana-3-transparent-backgrounds-and-raster-layers); use the same task to completion for asynchronous work.

## Gemini-native clients

For clients already using Gemini `generateContent`, put the Gemini model ID in the URL (for example, `gemini-nano-banana-3`), not `nano-banana-3` in the body. The result is image bytes in `candidates[].content.parts[].inlineData`, not an image URL or a task ID. See the [request, model sizes and result handling](SKILL.md#gemini-native-image-generation-and-editing) and the [public Gemini guide (简体中文)](https://platform.acedata.cloud/documents/gemini-generate-content-api?lang=zh-CN).

## Optional: create a dedicated credential

After the first run, use **Manage Keys → Create** if you need a separate scope, expiry or spending limit. It is not a prerequisite for the General application key. Follow the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) and include both `/nano-banana/images` and `/nano-banana/tasks` in any **Allowed APIs** restrictions.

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
