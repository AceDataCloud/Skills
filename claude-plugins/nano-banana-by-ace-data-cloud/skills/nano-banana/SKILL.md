---
name: nano-banana
description: Use Nano Banana image tools through an Ace Data Cloud account in Claude Code, including setup and retrieval of the same task. Applies when the user requests Nano Banana; it does not change Claude's chat model.
license: Apache-2.0
---

# Nano Banana

This plugin supplies a service-specific workflow and connects the existing Ace MCP. Credentials come from the plugin's masked **Ace Data Cloud API Token** option, not from prompts or another vendor's environment variables.

## Setup and free check

If tools are absent or unauthorized, direct the user to `/plugin` → Installed → this plugin → Configure options. They need an Ace service API Token with the relevant allowed APIs and balance; use [Applications](https://platform.acedata.cloud/console/applications?utm_source=claude&utm_medium=referral&utm_campaign=evergreen) to configure access and check [service pricing](https://platform.acedata.cloud/models?utm_source=claude&utm_medium=referral&utm_campaign=evergreen). The [illustrated setup](https://github.com/AceDataCloud/Skills/blob/b665ca75de7e0c553fd234c3b9dfe252613247fc/claude-plugins/nano-banana-by-ace-data-cloud/README.md) shows where to find the key. Do not ask them to paste a token into this conversation or alter a global credential.

Explain these setup steps and supported operations without calling a remote tool. This server currently has no local model-list tool; do not create an image as an installation check.

## Use the service

The related tool names are `nanobanana_generate_image`, `nanobanana_edit_image`, `nanobanana_get_task`. Inspect the connected tool's live input schema for currently supported model IDs and parameters; do not invent a model or rely on another service's defaults.

For Nano Banana 3, explicitly select `model="nano-banana-3"` only if the connected tool schema accepts it. It supports generation and reference-image editing at `1K`, `2K`, `4K` and `8K`, including `1:4`, `4:1`, `1:8` and `8:1` aspect ratios; ratio availability depends on the model. Editing needs `image_urls` and a prompt; for all Nano Banana models, omit `aspect_ratio` to let the model use input-image framing. `resolution` independently sets a tier, not guaranteed final pixel dimensions. Explicit `auto` selects a supported preset from recognized prompt layout instructions; otherwise editing uses reference-image framing, including sharpness-only or “2K” prompts. An explicit ratio reframes and may redraw the image. There is no `nano-banana-3:official` variant. This model's publication on `/nano-banana/images` does not establish OpenAI-compatible image-route support.

Before submitting, check [current Nano Banana pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing&utm_source=claude&utm_medium=referral&utm_campaign=evergreen). Nano Banana 3 costs 0.28 Credits per successful image at 1K/2K, 0.44 at 4K and 0.71 at 8K; `count` is 1–4 (default 1), and partial success is charged only for returned images. Retain the same task ID and require a nonempty `finished_at` with `response.success=true` before returning `response.data[].image_url`; missing/empty `finished_at` is pending, even if a preview URL exists. Consult the [API document](https://platform.acedata.cloud/documents/nano-banana-images?utm_source=claude&utm_medium=referral&utm_campaign=evergreen) and [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create?utm_source=claude&utm_medium=referral&utm_campaign=evergreen).

For Nano Banana 3 only, use `background="transparent"` for a standalone Alpha-channel PNG. To split an authorized reference, use editing with a prompt, `image_urls`, `layers=true` and `count=1`; omit `background` or select `auto`/`opaque`, not `transparent`. On terminal success, stack `data[].image_url` in ascending `z_index`: 0 is the opaque base, then transparent foreground PNGs on the same canvas. One successful layer group is billed once at the selected resolution, not per layer. Inspect the connected schema for 8K, `background` and `layers` individually; if unsupported, report that limitation instead of sending unsupported fields.

For generation/editing, collect the user's intended input, model and output limits, point out that this is paid through Ace Credits, and use the existing authorization for that exact request. If price or intended limits are unclear, resolve those before submitting. A setup request or a request to explain options does not authorize generation. Send only the prompt and any user-selected references needed for that operation, not the rest of the conversation or unrelated files.

When an operation returns only a task ID, retain that exact ID and poll the related get-task tool at the documented interval until success or failure. Do not submit again to check progress, automatically retry billable writes, or treat a task ID/partial preview as completion. If the result already contains terminal success and final media URLs, report those. Surface rate-limit, moderation, balance and internal errors accurately rather than claiming success.

This plugin does not make Nano Banana a native Claude chat model, and installation does not establish Anthropic directory approval. The full existing API reference remains maintained at https://github.com/AceDataCloud/Skills/tree/main/skills/nano-banana-image; read it only when an advanced action needs it.
