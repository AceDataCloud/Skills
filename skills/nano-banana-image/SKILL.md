---
name: nano-banana-image
description: Generate or edit Nano Banana images via Ace Data Cloud's Nano Banana Images or Gemini Generate Content APIs. Use for reference-image editing, Nano Banana 3 transparent PNGs, raster layers or up to 8K output.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
compatibility: Requires ACEDATACLOUD_API_TOKEN in the agent process environment and HTTPS access to api.acedata.cloud. See README.md for installation and key setup.
---

# Nano Banana by Ace Data Cloud

Generate and edit AI images through AceDataCloud's NanoBanana (Gemini-based) API.

## Install and connect from skills.sh

This integration is maintained by **Ace Data Cloud**; it is not an official Nano Banana publisher listing. Install only this Skill with `npx skills add acedatacloud/skills --skill nano-banana-image --yes`, or use the [public skills.sh page](https://skills.sh/acedatacloud/skills/nano-banana-image). Keep the slug `nano-banana-image` when selecting it.

Read the [illustrated first-run guide](README.md) ([简体中文](readme.zh-CN.md)) for registration, **Applications → General application**, API key access and price checks, and the environment variable location for your coding agent. For skills.sh installations, use this guide; any ClawHub-specific setup applies only to OpenClaw. The shared references linked here are online because focused installs do not include sibling `_shared/` folders.

## ClawHub / OpenClaw setup

1. Install the official Skill with `clawhub install @acedatacloud/nano-banana`. Check that the ClawHub publisher is **@acedatacloud**.
2. Sign in at [AceDataCloud → Applications](https://platform.acedata.cloud/console/applications), open **General application** (initialize it if prompted). Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. Check Nano Banana access, balance and [current pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing). Copy the key value without `Bearer `; a `platform-...` management token is not a service API key.

   ![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

   [Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create)
3. If you enable **Allowed APIs** restrictions, include `/nano-banana/images` and `/nano-banana/tasks`. Advanced workflows below may call additional routes.
4. On the OpenClaw Gateway host, put `ACEDATACLOUD_API_TOKEN=your_api_key_here` in `~/.openclaw/.env`, then restart the Gateway and start a new session. For a direct terminal test, run `export ACEDATACLOUD_API_TOKEN="your_api_key_here"` in that shell. Never put the key in a prompt or commit an `.env` file.
5. Run the **Quick Start** below. If this workflow returns a task ID, query that same task until it finishes; do not submit the same billable request again just to check progress.

[Illustrated key setup, first run, and troubleshooting](https://github.com/AceDataCloud/Skills#first-run-with-clawhub-and-openclaw) · [Token details](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/authentication.md)

## Quick Start

Check [current pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing) and obtain authorization for one billable image. This synchronous request and matching response excerpt are from the Backend [integration guide (简体中文)](https://platform.acedata.cloud/documents/nano-banana-images-integration?lang=zh-CN); no generation was run for this Skill. It uses Pro because the source does not supply a Nano Banana 3 response example.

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

Open the actual returned `data[].image_url`; the excerpt omits the echoed `prompt`. New requests return their own IDs and images. Keep `task_id` and `trace_id` for recovery.

### Retrieve the same task to completion

For nonblocking generation or editing, set `async:true`, or supply a public `callback_url`. Save the submission's `task_id` and query **that same task** with `POST /nano-banana/tasks`, using the same Bearer token and `{"action":"retrieve","id":"YOUR_TASK_ID"}`. The native task record uses `id`, `finished_at` and `response`, not a generic `state:"complete"` requirement. Missing/empty `finished_at` means pending, even if a preview URL is present. Continue bounded polling of the same ID; never submit generation again merely to poll. Once `finished_at` is nonempty, inspect `response.success`: only `true` with usable `response.data[].image_url` is successful output. On `false`, report the returned error instead. Apply the same completion check after a callback or disconnect. See [task polling](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/async-tasks.md); no asynchronous response examples are fabricated here.

## Models

| Model | Best For |
|-------|----------|
| `nano-banana` | Standard image generation (default) |
| `nano-banana-2-lite` | Fast, lightweight second-generation model |
| `nano-banana-2` | Improved quality, second generation |
| `nano-banana-2.1` | Efficient model; 1K, 2K, and 4K generation and editing |
| `nano-banana-3` | 1K, 2K, 4K and 8K generation and reference-image editing, transparent PNGs and aligned raster layers |
| `nano-banana-pro` | Highest quality, most detailed output |
| `nano-banana:official` | Official channel variant of `nano-banana` |
| `nano-banana-2-lite:official` | Official channel variant of `nano-banana-2-lite` |
| `nano-banana-2:official` | Official channel variant of `nano-banana-2` |
| `nano-banana-pro:official` | Official channel variant of `nano-banana-pro` |

## Workflows

### 1. Text-to-Image

```json
POST /nano-banana/images
{
  "action": "generate",
  "prompt": "a photorealistic macro shot of morning dew on a spider web",
  "model": "nano-banana-2.1",
  "aspect_ratio": "16:9",
  "resolution": "2K"
}
```

### 2. Image Editing

Edit existing images using natural language instructions — no mask needed. Pass source images via `image_urls`.

For all Nano Banana models, omit `aspect_ratio` to let the model use the input image as the framing reference. `resolution` independently selects the resolution tier, not guaranteed final pixel dimensions. With `aspect_ratio:"auto"`, recognized ratio, orientation or layout instructions in the prompt select a supported preset; otherwise editing uses reference-image framing and generation uses the default frame. A prompt asking only for sharpness or “2K” still uses reference-image framing when editing. An explicit ratio reframes the output and may redraw the image.

```json
POST /nano-banana/images
{
  "action": "edit",
  "prompt": "change the background to a starry night sky",
  "image_urls": ["https://example.com/photo.jpg"],
  "model": "nano-banana-2.1",
  "resolution": "2K"
}
```

### 3. Nano Banana 3 generation and editing

Explicitly select `model:"nano-banana-3"` on the native `/nano-banana/images` endpoint; omitting `model` still selects `nano-banana`. It supports 1K, 2K, 4K and 8K for both actions; 8K is exclusive to `nano-banana-3`. Choose a supported ratio for the selected model; Nano Banana 3 also supports long `1:4`, `4:1`, `1:8` and `8:1` frames.

```json
POST /nano-banana/images
{
  "action": "generate",
  "model": "nano-banana-3",
  "prompt": "A yellow banana on a cobalt blue ceramic plate, cream background, soft morning light, overhead product photograph, no text",
  "aspect_ratio": "8:1",
  "resolution": "8K",
  "count": 1
}
```

For editing, provide at least one authorized, accessible reference in `image_urls` and describe the change. Replace `HTTPS_REFERENCE_IMAGE_URL` below with your actual reference. Omit `aspect_ratio` to let the model use input-image framing as described above; use an explicit ratio only when reframing is intended.

```json
POST /nano-banana/images
{
  "action": "edit",
  "model": "nano-banana-3",
  "prompt": "Change the blue plate to white, preserve the banana position, overhead angle and lighting",
  "image_urls": ["HTTPS_REFERENCE_IMAGE_URL"],
  "resolution": "2K",
  "count": 1
}
```

Read synchronous results from `data[].image_url`; for asynchronous requests use the same-task procedure above. A 1:1 Nano Banana 3 image has 1024, 2048, 4096 or 8192 pixels per side at 1K, 2K, 4K or 8K respectively. No `nano-banana-3:official` variant is published. Do not infer support on `/openai/images/generations`, `/openai/images/edits` or their public aliases from native model availability.

### 4. Nano Banana 3 transparent backgrounds and raster layers

Only `nano-banana-3` supports `background` and `layers`. For a standalone transparent asset, set `background:"transparent"`; the returned PNG has an Alpha channel. Use `auto` to let the model choose or `opaque` for an opaque background.

```json
POST /nano-banana/images
{
  "action": "generate",
  "model": "nano-banana-3",
  "prompt": "A yellow banana sticker, isolated on a transparent background, no text",
  "background": "transparent",
  "resolution": "1K",
  "count": 1
}
```

To split an existing image, provide an authorized, accessible reference and describe the desired layers. Replace `HTTPS_REFERENCE_IMAGE_URL` with your reference. Set `layers:true` and `count:1`; omit `background` or select `auto`/`opaque`. Do not combine layers with `background:"transparent"`.

```json
POST /nano-banana/images
{
  "action": "edit",
  "model": "nano-banana-3",
  "image_urls": ["HTTPS_REFERENCE_IMAGE_URL"],
  "prompt": "Separate the background, the main subject and the title into aligned layers.",
  "resolution": "1K",
  "layers": true,
  "count": 1
}
```

Read the actual `data[]` entries and stack their `image_url` assets in ascending `z_index`. Index 0 is the opaque base with obscured regions filled in; subsequent layers are transparent foreground PNGs on the same canvas. These are raster layers, not an editable vector or PSD document. One successful layer group is billed once at the selected resolution, not per returned layer. For complex images, set `async:true` or a callback and query the same task to completion; read completed layers from `response.data[]`. The source supplies no matching response examples for these requests; do not relabel the Pro Quickstart result or invent layer URLs.

## Parameters

| Parameter | Values | Description |
|-----------|--------|-------------|
| `action` | `"generate"`, `"edit"` | Operation mode |
| `model` | `"nano-banana"`, `"nano-banana-2-lite"`, `"nano-banana-2"`, `"nano-banana-2.1"`, `"nano-banana-3"`, `"nano-banana-pro"`, `"nano-banana:official"`, `"nano-banana-2-lite:official"`, `"nano-banana-2:official"`, `"nano-banana-pro:official"` | Model to use; 2.1 and 3 have no `:official` variant |
| `prompt` | string | Image description or editing instruction |
| `image_urls` | array of strings | Source image URLs (required for edit action) |
| `count` | integer, 1–4 | Default 1; only successful images are returned and billed; layers require 1 |
| `background` | `"auto"`, `"opaque"`, `"transparent"` | Nano Banana 3 only; transparent produces an Alpha-channel PNG |
| `layers` | boolean | Default false; Nano Banana 3 only; true requires count 1 and omitted/auto/opaque background |
| `aspect_ratio` | `"auto"`, `"1:1"`, `"3:2"`, `"2:3"`, `"16:9"`, `"9:16"`, `"4:3"`, `"3:4"`, `"21:9"`, `"5:4"`, `"4:5"`, `"1:4"`, `"4:1"`, `"1:8"`, `"8:1"` | Model-dependent output ratio; Nano Banana 3 supports the long 1:4, 4:1, 1:8 and 8:1 frames |
| `resolution` | `"1K"`, `"2K"`, `"4K"`, `"8K"` | Default 1K; `nano-banana` and `nano-banana-2-lite` support only 1K; 2, 2.1, 3, and Pro support 1K/2K/4K; only Nano Banana 3 supports 8K |
| `callback_url` | string | Public callback URL; returns a task ID immediately |
| `async` | boolean | `true` returns a task ID without requiring a callback |

To use 2.1, explicitly set `model:"nano-banana-2.1"`; omitting `model` still selects `nano-banana`. For nonblocking requests, set `async:true`, retain `task_id`, and poll `/nano-banana/tasks` to terminal success before returning an image. No `nano-banana-2.1:official` variant is published.

The same 2.1 model is also accepted by `POST /openai/images/generations` (public alias `/v1/images/generations`) and `POST /openai/images/edits` (public alias `/v1/images/edits`). Those use their own OpenAI-compatible schemas (`image` for JSON editing, not `image_urls`; `size` rather than this endpoint's `resolution`/`aspect_ratio`). Check that endpoint's current schema before reusing a request; do not assume identical response fields. Prices depend on the current service/package; consult live pricing rather than hard-coding a per-call USD amount.

## Gemini-native image generation and editing

Use this workflow when the client expects Gemini `contents` and `parts`. The public model ID goes in `POST /v1/models/{model}:generateContent` (the `/v1beta` version also works), not in the JSON body. Use the same AceDataCloud service Bearer key and check that it permits Gemini Generate Content. The Nano Banana Images and OpenAI-compatible routes use different request and response fields.

| Nano Banana model | Gemini model ID | `imageSize` | `streamGenerateContent?alt=sse` |
|---|---|---|---|
| Nano Banana | `gemini-2.5-flash-image` | 1K | Yes |
| Nano Banana 2 | `gemini-3.1-flash-image` | 512px, 1K, 2K, 4K | Yes |
| Nano Banana Pro | `gemini-3-pro-image` | 1K, 2K, 4K | Yes |
| Nano Banana 2 Lite | `gemini-3.1-flash-lite-image` | 1K | No |
| Nano Banana 2.1 | `gemini-nano-banana-2.1` | 1K, 2K, 4K | No |
| Nano Banana 3 | `gemini-nano-banana-3` | 1K, 2K, 4K, 8K | No |

Use `generationConfig.imageConfig.imageSize` (default `1K`). Nano Banana 2 also accepts `512` and `0.5K` for `512px`; 2 Lite also accepts `1024px` for `1K`. Omit `candidateCount` or set it to `1`; if specifying `responseModalities`, include `IMAGE` (`TEXT` can accompany it).

```bash
curl --fail-with-body -sS 'https://api.acedata.cloud/v1/models/gemini-nano-banana-2.1:generateContent' \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"contents":[{"role":"user","parts":[{"text":"Create a product photo of a blue ceramic mug on a white background."}]}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"imageSize":"1K","aspectRatio":"1:1"}}}' \
  -o response.json
```

- To edit, include the authorized reference in the same user message's `parts` as `inlineData` with the actual `mimeType` and base64-encoded `data`, plus the text instruction. For multi-turn edits, preserve the original response parts in order and keep `thoughtSignature` attached to its original part.
- To save the result, read `candidates[].content.parts[].inlineData` from the actual response. Base64-decode each image part's `data` using its `mimeType` to choose the file extension; skip `thought: true` parts. A text-only result is not an image, and there is no Nano Banana task to poll for this request. The public guide does not supply a matching image response for this example.
- Check [current Gemini pricing](https://platform.acedata.cloud/services/gemini?tab=pricing). On this route, one successful image result is billed once by model and size, including a result with multiple layer parts. Text-only results and requests with no generated image do not incur the image charge. See the [Gemini Generate Content guide (简体中文)](https://platform.acedata.cloud/documents/gemini-generate-content-api?lang=zh-CN).

## Pricing and partial success

Check [current Nano Banana pricing](https://platform.acedata.cloud/services/nano-banana?tab=pricing) before every paid submission. At the pinned contract rates, `nano-banana-3` costs **0.28 Credits per successful image at 1K/2K**, **0.44 Credits at 4K** and **0.71 Credits at 8K**. Only Nano Banana 3 supports 8K. `nano-banana-2` remains 0.28 Credits at 1K/2K and 0.33 at 4K; do not apply that 4K rate to Nano Banana 3 or other models. Without layers, request `count` 1–4 (default 1). Partial success returns only successful images in `data`; three requested with two successful images bills two, not three. With `layers:true`, use `count:1`: a successful layer group is billed once at the resolution rate, regardless of the number of returned layers. A failed or safety-refused image is not billed; all safety-refused calls return HTTP 403. Retain actual result and usage records rather than inventing a final charge.

## Optional: dedicated credential

After the first run, use **Manage Keys → Create** only if you need a separate scope, expiry or spending limit. This is not required to use the General application key. Follow the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) and include both generation and task lookup in **Allowed APIs** restrictions.

## Gotchas

- Editing does **NOT** require a mask — just describe the change in natural language
- Editing uses the same `/nano-banana/images` endpoint with `action: "edit"` and `image_urls` array (not a separate `/edit` path)
- `nano-banana-2.1` and `nano-banana-3` support 1K, 2K, and 4K; only `nano-banana-3` also supports 8K, `background` and `layers`
- For MCP, inspect the connected model and parameter schema before requesting 8K, transparency or layers; report unsupported fields rather than silently substituting or assuming parity with the native API
- `:official` variants (e.g., `nano-banana:official`) route through the official channel
- Task polling uses `id` (not `task_id`) in the `/nano-banana/tasks` request body
- Aspect ratio uses colon notation (e.g., `"16:9"`) not pixel dimensions
- The Gemini-based model excels at understanding complex, conversational editing instructions

> **MCP:** `pip install mcp-nanobanana-pro` | Hosted: `https://nanobanana.mcp.acedata.cloud/mcp` | See [all MCP servers](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/mcp-servers.md)
