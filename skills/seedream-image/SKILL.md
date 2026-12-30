---
name: seedream-image
description: Generate, edit, stream, or decompose images with Seedream 5.5 or 5.0 via AceDataCloud. Use for text-to-image, reference-image editing, related image sets, transparent-background edits, or editable layer extraction.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.1"
compatibility: Requires ACEDATACLOUD_API_TOKEN (get an API key at https://platform.acedata.cloud/console/applications). Optionally pair with mcp-seedream-pro or seedream-cli.
---

# Seedream Image

Use `POST https://api.acedata.cloud/seedream/images`. Authenticate with `Authorization: Bearer $ACEDATACLOUD_API_TOKEN` and JSON request bodies.

## First-time setup

1. Install the official Skill with `clawhub install @acedatacloud/seedream`. Check that the ClawHub publisher is **@acedatacloud**.
2. Sign in at [AceDataCloud → Applications](https://platform.acedata.cloud/console/applications), open **General application** (initialize it if prompted). Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. Copy the key value without `Bearer `; a `platform-...` management token is not a service API key.

   ![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

3. On the OpenClaw Gateway host, put `ACEDATACLOUD_API_TOKEN=your_api_key_here` in `~/.openclaw/.env`, then restart the Gateway and start a new session. For a direct terminal test, run `export ACEDATACLOUD_API_TOKEN="your_api_key_here"` in that shell. Never put the key in a prompt or commit an `.env` file.
4. Follow the **Generate or edit** example below. If the response is still pending, query that same task until it finishes; do not submit the same billable request again just to check progress.

[Detailed API key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current Seedream pricing](https://platform.acedata.cloud/services/seedream?tab=pricing) · [API guide (简体中文)](https://platform.acedata.cloud/documents/seedream-images-integration)

## Generate or edit

Check Seedream access, balance and current price before this billable synchronous request.

```bash
curl https://api.acedata.cloud/seedream/images \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "model": "doubao-seedream-5-0-lite-260128",
    "prompt": "A single matte blue cube centered on a clean white studio background, neutral lighting"
  }'
```

```json
{
  "success": true,
  "task_id": "80ceeed1-17d4-4eb7-82e0-18b34290f36e",
  "trace_id": "96b7fdc8-0fc8-4e2e-82a9-83c0a82f0a08",
  "data": [
    {
      "prompt": "A single matte blue cube centered on a clean white studio background, neutral lighting",
      "size": "2048x2048",
      "image_url": "https://cdn.acedata.cloud/assets/examples/seedream/db93b46e-c302-4676-8a11-63f0ba638a27-1c6f66f6b7e8.jpg"
    }
  ]
}
```

This is the [public integration guide's response (简体中文)](https://platform.acedata.cloud/documents/seedream-images-integration), not a call run for this Skill. New calls return their own IDs and images. Open `data[].image_url` and persist the files promptly; retain the top-level `task_id` for recovery.

## Optional dedicated credential and restrictions

After the first run, use **Manage Keys → Create** only if a project needs a separate API scope, spending limit or expiry. Follow the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create); it is not required to use the General application key. If **Allowed APIs** restrictions are enabled, include `/seedream/images` and `/seedream/tasks`; advanced workflows may need additional routes.

## Pick the model from the requested capability

| Model | Use for |
|---|---|
| `doubao-seedream-5-5-261028` | Multi-turn editing, native transparent PNG, up to 99 editable layers and optional OCR |
| `doubao-seedream-5-0-flash-260915` | Fast single-image generation and editing, up to 16 editable layers |
| `doubao-seedream-5-0-pro-260628` | Precise editing, up to 16 editable layers, fast prompt optimization |
| `doubao-seedream-5-0-lite-260128` | Related image sets, streaming and web search |

5.5, 5.0 Flash and 5.0 Pro accept up to 10 references and support `1K`, `1.5K` and `2K`. Use 5.0 Lite for grouped generation. Its supported presets are `2K`, `3K` and `4K`. Seedream 4.5 and 4.0 remain available for compatibility.

## Related image sets and editing

```json
POST /seedream/images
{
  "model": "doubao-seedream-5-0-lite-260128",
  "prompt": "a four-panel storyboard of a courier crossing a rainy neon city",
  "size": "2K",
  "sequential_image_generation": "auto",
  "sequential_image_generation_options": {"max_images": 4},
  "watermark": false
}
```

For editing, add `image` as one URL/Base64 string or an array. `response_format` is `url` or `b64_json`; 5.5 and 5.0 Pro/Flash/Lite support `output_format` as `jpeg` or `png`. Explicit dimensions use `WIDTHxHEIGHT` and must satisfy the selected model's pixel and aspect-ratio limits.

Use Lite web search only when current information matters:

```json
{"tools": [{"type": "web_search"}]}
```

## Generate or edit with a transparent background

For text-to-image with Seedream 5.5, set `background: "transparent"` and use PNG. Seedream 5.0 Pro and Flash support transparent output when editing one reference with an alpha channel:

```json
{
  "model": "doubao-seedream-5-0-pro-260628",
  "prompt": "replace the parrot with a peacock",
  "image": "https://example.com/layer.png",
  "background": "transparent",
  "output_format": "png",
  "size": "1.5K"
}
```

Do not combine `background` with layer decomposition. `transparent` with JPEG is invalid.

## Decompose an image into editable layers

`layer_decomposition` is supported by 5.5, 5.0 Flash and 5.0 Pro and requires one PNG/JPEG. Omit `prompt` for automatic decomposition, describe desired elements in natural language, or use normalized `<bbox>` coordinates.

```bash
curl https://api.acedata.cloud/seedream/images \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "doubao-seedream-5-5-261028",
    "image": "https://example.com/poster.png",
    "layer_decomposition": true,
    "layer_decomposition_options": {"max_images": 12, "text_recognition": true},
    "size": "auto",
    "watermark": false
  }'
```

The response contains one base image (`z_index: 0`) and the generated transparent PNG layers. 5.5 supports up to 99 layers and returns recognized styled text in `data[].text_recognition` when requested. 5.0 Pro and Flash support up to 16 layers. Each layer can include `name`, `description`, and `bounding_box.absolute`/`normalized`. To recompose, scale each layer to its bounding-box width and height, place it at left/top, and draw in ascending `z_index`. Any layer failure fails the whole decomposition.

## Async tasks

Generation can take time. For asynchronous submission (`"async": true`), save the returned top-level `task_id`. Query `POST /seedream/tasks` with `{"action":"retrieve","id":"<task_id from above>"}` and the same Bearer token. Missing or empty `finished_at` means pending; query that same ID until it finishes, then inspect `response.success` and successful `response.data[].image_url` or per-item errors. Never submit generation again to check progress.

Follow [async task polling](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/async-tasks.md); use the synchronous example above for a worked request/result pair. Use `callback_url` only when a real public webhook exists. Do not use a health endpoint as a fake callback.

## Streaming

Lite/4.x support streaming. Send `"stream": true` with `Accept: application/x-ndjson`; read one normalized JSON event per line until `image_generation.completed`. Do not combine streaming with `async` or `callback_url`.

- `image_generation.partial_succeeded`: one generated image
- `image_generation.partial_failed`: one failed item; other Lite images may still succeed
- `image_generation.completed`: final usage and the only billing completion

## Agent tools

- MCP: `pip install mcp-seedream-pro`; use `seedream_generate_image`, `seedream_edit_image`, `seedream_decompose_image`, then poll with `seedream_get_task`.
- CLI: `pip install seedream-cli`; use `seedream generate`, `seedream edit`, `seedream decompose`, or `seedream generate --stream --json`.
- Hosted MCP: `https://seedream.mcp.acedata.cloud/mcp`.

MCP image tools are asynchronous, so use REST or CLI for real-time streaming.

## Result and billing safeguards

- URL results expire; persist files promptly.
- Lite `data[]` may mix successful images and per-item `error` objects. Count only successful images.
- The base and each successful layer count as outputs.
- 5.5 generation, editing and decomposition cost 0.226 Credits per successful output at ≤2,610,000 actual pixels, or 0.400 Credits above that threshold within supported sizes. Each input reference costs 0.087 Credits once per request, not per output. Decomposition uses these same output rates, not Pro's half-rate rule.
- 5.0 Flash generation, editing and decomposition cost 0.209 Credits per successful output at every supported size; input references are free. The base image and successful layers use the same flat rate.
- Before submitting decomposition, estimate 5.5 against `layer_decomposition_options.max_images` (2–100, default 30, including the base) and Flash against up to 17 outputs including the base. These output ceilings are estimates, not final billed quantities.
- 5.0 Pro includes the first reference image; each additional reference costs 0.035 Credits once per request, not per output. Ordinary successful outputs cost 0.53 Credits at the low pixel tier (≤2,610,000 actual pixels) or 1.06 Credits at the high tier (above that threshold); decomposition uses half the corresponding output rate (0.265 / 0.53 Credits). One low-tier output with 1, 2 or 7 references therefore estimates 0.53, 0.565 or 0.74 Credits.
- Pro decomposition estimates allow up to 17 outputs including the base. Lite/4.5/4.0 grouped estimates use the requested `sequential_image_generation_options.max_images`, limited by input references plus outputs ≤15. A requested maximum is not the successful output count.
- Settle by actual successful outputs and their actual pixel tiers; apply reference fees only once under the selected model's rules. Do not multiply reference fees by group/layer output count.
- Preserve `z_index`, bounding boxes, item errors, `tools`, and `usage`; do not flatten the response to a URL list.
- Never estimate final billed cost from requested size alone. Use the returned `cost`/usage and the live pricing page: https://platform.acedata.cloud/services/seedream?tab=pricing.
