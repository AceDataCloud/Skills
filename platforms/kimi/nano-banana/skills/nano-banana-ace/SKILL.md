---
name: nano-banana-ace
description: Generate or edit Nano Banana image through Ace Data Cloud and retrieve the same task’s final result in Kimi Code. Use for explicit Nano Banana requests, not other media providers.
---

# Nano Banana by Ace Data Cloud

This plugin exposes only the Nano Banana workflow through the existing hosted Ace service. It does not change the conversation’s LLM provider.

Start by checking the connected tool schema. For setup inspection use `/mcp` and the tool schema; this plugin has no model-list tool and must not generate an image just to check connectivity. Never read, echo, or ask the user to paste an API Token into the conversation; it belongs in `ACEDATACLOUD_API_TOKEN` before Kimi starts.

For a new request, confirm the requested model/action, required inputs and current price are understood. Submit `nanobanana_generate_image` once only when the user has authorized the operation and its cost. Do not enable automatic generation retries or substitute a different model family.

Save the exact returned task_id. Use `nanobanana_get_task` to query that same task, observing server polling guidance. When it is still pending, explain that status and stop after a bounded check; let the user resume with the same ID. Never submit another generation to poll. Use nanobanana_get_task with the original task_id. Pending is not success; inspect terminal state and error before returning final image URLs. Do not silently switch to a different image family.

For Nano Banana 3, inspect the connected schema and explicitly select `model="nano-banana-3"` only if accepted. The native `/nano-banana/images` API supports generation and reference-image editing at `1K`, `2K`, `4K` and `8K`, including `1:4`, `4:1`, `1:8` and `8:1` ratios; availability depends on the model. Editing requires a prompt and authorized `image_urls`. For all Nano Banana models, omit `aspect_ratio` to let the model use input-image framing. `resolution` independently sets a tier, not guaranteed final pixel dimensions. Explicit `auto` selects a supported preset from recognized prompt layout instructions; otherwise editing uses reference-image framing, including sharpness-only or “2K” prompts. An explicit ratio reframes and may redraw the image. There is no `nano-banana-3:official` variant; do not infer OpenAI-compatible image-route support.

Check [current Nano Banana pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing): Nano Banana 3 costs 0.28 Credits per successful image at 1K/2K, 0.44 at 4K and 0.71 at 8K. `count` is 1–4 (default 1); partial success bills only returned images. When reading task records, missing/empty `finished_at` is pending even with a preview URL; require a nonempty `finished_at` and `response.success=true` before returning `response.data[].image_url`. [API document](https://platform.acedata.cloud/documents/nano-banana-images) · [Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create)

For Nano Banana 3 only, use `background="transparent"` for a standalone Alpha-channel PNG. To split an authorized reference, use editing with a prompt, `image_urls`, `layers=true` and `count=1`; omit `background` or select `auto`/`opaque`, not `transparent`. On terminal success, stack `data[].image_url` in ascending `z_index`: 0 is the opaque base, then transparent foreground PNGs on the same canvas. One successful layer group is billed once at the selected resolution, not per layer. Inspect the connected schema for 8K, `background` and `layers` individually; if unsupported, report that limitation instead of sending unsupported fields.

If the user supplies an existing task ID, query it directly without generating. If a request returns 401/403, explain key/scope or moderation errors without requesting secrets; for 429 wait and reduce concurrency; for 5xx/timeout inspect the existing task before any separately approved resubmission.

The release bundles the [canonical service guide](../../references/nano-banana-image/SKILL.md). In a source checkout, see the [shared Skill](https://github.com/AceDataCloud/Skills/tree/main/skills/nano-banana-image). Use the tools in this plugin’s manifest for Kimi requests.
