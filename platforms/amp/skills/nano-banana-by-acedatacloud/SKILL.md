---
name: nano-banana-by-acedatacloud
description: Generate or edit Nano Banana images through Ace Data Cloud, then retrieve the completed image from the same task. Use for Nano Banana requests, not GPT Image or chat.
license: Apache-2.0
metadata:
  author: Ace Data Cloud
  version: "1.0.0"
  category: image
---

# Nano Banana by Ace Data Cloud

Generate or edit Nano Banana images through Ace Data Cloud, then retrieve the completed image from the same task. Use for Nano Banana requests, not GPT Image or chat.
This is an Ace Data Cloud integration, not an official Nano Banana or Amp plugin endorsement.

## Setup and tool scope

Requires Amp native Skill MCP support, an existing Amp login, and `ACEDATACLOUD_API_TOKEN` in the environment that starts Amp.

For application-token setup and troubleshooting, see the service guide in [English](https://github.com/AceDataCloud/Skills/blob/main/platforms/amp/skills/nano-banana-by-acedatacloud/README.md) or [简体中文](https://github.com/AceDataCloud/Skills/blob/main/platforms/amp/skills/nano-banana-by-acedatacloud/README.zh-CN.md).
The sibling `mcp.json` connects only `nano-banana-ace` at `https://nanobanana.mcp.acedata.cloud/mcp` and limits tools to this service.
Reuse an existing matching connection; do not add a second server or alter unrelated settings.
Keep the API key in `ACEDATACLOUD_API_TOKEN`; never request it in the conversation, put it in a command argument, or print it.
Load this Skill to expose its MCP tools. Inspect the discovered input schema and configuration only. This Skill has no free model-list tool; do not generate an image as an installation test.

## Generation and retrieval

1. Confirm the user wants this image operation and accepts its [current pricing](https://platform.acedata.cloud/models?utm_source=amp&utm_medium=integration&utm_campaign=evergreen), parameters and output count. Choose a currently supported model and parameters with the user; do not silently substitute models, providers, prices, or resolution tiers.
2. Call `nanobanana_generate_image` exactly once for that requested operation. Use an edit tool only when the user provides authorized reference media and asks to edit it.
3. Save the returned task ID. Call `nanobanana_get_task(task_id="<original task ID>")` to retrieve the same task after pending results, disconnects or timeouts. Never submit generation again merely to poll.
4. When reading native task records, require a nonempty `finished_at` and `response.success=true`; return `response.data[].image_url` only then. Failure is terminal too. A pending task or an early media URL is not completion. Do not invent IDs, output links, media availability, completion or billing. Report the final status and returned media links; preserve upstream errors (including rate limit and moderation meaning).
5. On an uncertain submission, inspect its original task/request before any new paid request. A failed result is not permission to retry, change the model, or use a fallback.

## Nano Banana 3 selection

Inspect the connected generation/edit schema before selecting `model="nano-banana-3"`; if it is absent, explain the tool limitation rather than silently substituting a model. On `/nano-banana/images`, this public model supports `generate` and `edit` at `1K`, `2K`, `4K` and `8K`, including `1:4`, `4:1`, `1:8` and `8:1` ratios. Ratios are model-dependent. Editing requires a prompt and authorized `image_urls`; for all Nano Banana models, omit `aspect_ratio` to let the model use input-image framing. `resolution` independently sets a tier, not guaranteed final pixel dimensions. Explicit `auto` selects a supported preset from recognized prompt layout instructions; otherwise editing uses reference-image framing, including sharpness-only or “2K” prompts. An explicit ratio reframes and may redraw the image. There is no `nano-banana-3:official` variant; do not infer OpenAI-compatible image-route support.

Check [current Nano Banana pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing) before submission: Nano Banana 3 is 0.28 Credits per successful image at 1K/2K, 0.44 at 4K and 0.71 at 8K. `count` accepts 1–4, default 1; partial success bills only returned images. For task records, missing/empty `finished_at` means pending, even with a preview URL. Require a nonempty `finished_at` and `response.success=true`, then return `response.data[].image_url`. Keep querying the original task, not generating again. [API document](https://platform.acedata.cloud/documents/nano-banana-images) · [Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create)

For Nano Banana 3 only, use `background="transparent"` for a standalone Alpha-channel PNG. To split an authorized reference, use editing with a prompt, `image_urls`, `layers=true` and `count=1`; omit `background` or select `auto`/`opaque`, not `transparent`. On terminal success, stack `data[].image_url` in ascending `z_index`: 0 is the opaque base, then transparent foreground PNGs on the same canvas. One successful layer group is billed once at the selected resolution, not per layer. Inspect the connected schema for 8K, `background` and `layers` individually; if unsupported, report that limitation instead of sending unsupported fields.

Amp reasoning can have its own usage charge. Installation/tool discovery and API metadata are distinct from inference, generation, terminal media, and the account's usage record.
