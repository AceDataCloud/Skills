---
name: grok-video
description: Generate AI videos with Grok (xAI) via AceDataCloud API. Use when creating videos from text prompts or animating images using Grok's video generation models. Supports text-to-video and image-to-video with configurable resolution and aspect ratio.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
compatibility: Requires ACEDATACLOUD_API_TOKEN in .env file (see _shared/authentication.md).
---

# Grok Video Generation

Generate AI videos through AceDataCloud's Grok (xAI) API.

## Quick Start

1. Sign in at [AceDataCloud → Applications](https://platform.acedata.cloud/console/applications), open **General application** (initialize it if prompted). Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests.

   ![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

   [Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create)
2. Set `ACEDATACLOUD_API_TOKEN` in the shell that will run `curl`; for agent setup, see [shared authentication](../_shared/authentication.md). Keep the key out of chat and omit the `Bearer ` prefix from its value.
3. Check [current Grok pricing](https://platform.acedata.cloud/services/grok?tab=pricing) and get the user's approval before submitting one billable request. The synchronous example and result below are from the [Grok Videos integration guide (简体中文)](https://platform.acedata.cloud/documents/grok-videos-integration?lang=zh-CN).

```bash
curl -X POST https://api.acedata.cloud/grok/videos \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"A cinematic shot of a kitten chasing a butterfly in a sunlit garden","model":"grok-imagine-video-1.5-fast:reverse","resolution":"480p","duration":6}'
```

```json
{
  "success": true,
  "task_id": "b8976e18-32dc-4718-9ed8-1ea090fcb6ea",
  "trace_id": "fb751e1e-4705-49ea-9fd4-5024b7865ea2",
  "data": [
    {
      "id": "grok-imagine-video-1.5-fast:reverse:41eb9a5f-3b2d-4d1e-9f5a-6c2f1a0b9e77",
      "video_url": "https://cdn.acedata.cloud/c8cbf53aa0.mp4",
      "state": "succeeded"
    }
  ]
}
```

Open the actual returned `data[].video_url` for a `succeeded` video. Keep the real `task_id` and `trace_id` for recovery; new requests return their own IDs and URLs.

## Models and billing

| Model | Resolution | Duration | Input and billing |
|-------|-----------|----------|-------------------|
| `grok-imagine-video-1.5-fast:reverse` (default) | up to 1080p | 6–30s | Text or image. Per video: **0.77 Credits** for 6–10s, **1.97 Credits** for 11–20s, **3.06 Credits** for 21–30s. The rate does not vary by resolution. |
| `grok-imagine-video:reverse` | up to 1080p | 1–15s | Text or image. **0.126 Credits per output second** (e.g., 1.26 Credits for 10s). |
| `grok-imagine-video:official` | up to 1080p | 1–15s | Text or image. Billed per output second at the selected resolution. |
| `grok-imagine-video-1.5:official` | up to 1080p | 1–15s | **Image-to-video only** (`image_url` required). Billed per output second at the selected resolution. |
| `grok-imagine-video` | up to 720p | 1–15s | Base model, text-to-video only. |

Compare prices at the requested duration rather than assuming the default is always cheaper. Official variants can still bill a request rejected by content moderation. Confirm rates on the [pricing page](https://platform.acedata.cloud/services/grok?tab=pricing) before quoting or submitting.

## Workflows

### 1. Text-to-Video

Generate a video from a text description.

```json
POST /grok/videos
{
  "prompt": "a majestic eagle soaring over snow-capped mountains at dawn",
  "model": "grok-imagine-video-1.5-fast:reverse",
  "resolution": "720p",
  "aspect_ratio": "16:9",
  "duration": 6
}
```

### 2. Image-to-Video

Animate a still image into motion. Provide the image URL via `image_url`.

```json
POST /grok/videos
{
  "prompt": "the eagle lifts off and flies into the sunset",
  "image_url": "https://example.com/eagle.jpg",
  "model": "grok-imagine-video:official",
  "resolution": "720p",
  "aspect_ratio": "16:9"
}
```

### 3. Multi-Reference Generation

Supply up to several reference images via `reference_image_urls` for style or subject consistency.

```json
POST /grok/videos
{
  "prompt": "the character walks through a cyberpunk alley",
  "reference_image_urls": [
    "https://example.com/character.jpg",
    "https://example.com/style.jpg"
  ],
  "model": "grok-imagine-video-1.5-fast:reverse",
  "resolution": "1080p"
}
```

## Parameters

| Parameter | Values | Description |
|-----------|--------|-------------|
| `prompt` | string | Text description of the desired video |
| `model` | see Models table | Model to use (default: `grok-imagine-video-1.5-fast:reverse`) |
| `image_url` | URL | Single reference image for image-to-video |
| `reference_image_urls` | array of URLs | Multiple reference images for style/subject guidance |
| `aspect_ratio` | `"1:1"`, `"16:9"`, `"9:16"`, `"4:3"`, `"3:4"`, `"3:2"`, `"2:3"` | Output aspect ratio |
| `resolution` | `"480p"`, `"720p"`, `"1080p"` | Output resolution (default: `480p`; `1080p` only for `:reverse`/`:official` models) |
| `duration` | integer | Duration in seconds (default: 6) |
| `callback_url` | URL | Webhook URL for async delivery |
| `async` | boolean | Return a task ID immediately for polling |

## Task Queries

For nonblocking generation, add `"async": true` or supply `callback_url` in the original generation request. Save its returned `task_id`; acceptance is not completion. Using the same API key, `POST /grok/tasks` with `action` set to `retrieve` and the original `task_id` in `id`.

If the returned task has no `finished_at` or it is null, keep polling the same ID with [bounded backoff](../_shared/async-tasks.md); never resubmit generation to check progress. When the task finishes, require `response.success: true` and a `succeeded` item with a usable `response.data[].video_url` before reporting success. If the task failed, report the returned error, not a video. See the [Grok Tasks integration guide (简体中文)](https://platform.acedata.cloud/documents/grok-tasks-integration?lang=zh-CN).

For batch lookup on the same endpoint, use `action` set to `retrieve_batch`, with the existing task IDs in the `ids` array.

## Gotchas

- `1080p` resolution is only supported by `:reverse` and `:official` model variants
- `image_url` provides a single driving image; `reference_image_urls` provides multiple style/subject references
- If the connection drops, reconcile the original task or usage record before submitting again. Keep the original `task_id` and `trace_id` for support.

> **MCP:** See [MCP servers](../_shared/mcp-servers.md) for tool-use integration.
