---
name: veo-video
description: Generate AI videos with Google Veo via AceDataCloud API. Use when creating videos from text descriptions, animating still images into video, blending reference images into video, or upscaling existing videos to 1080p. Supports Veo 3.1 Lite and legacy Veo generation IDs.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
compatibility: Requires ACEDATACLOUD_API_TOKEN in .env file (see _shared/authentication.md). Optionally pair with mcp-veo for tool-use.
---

# Veo Video Generation

Generate 8-second 720p or 1080p videos through AceDataCloud's Google Veo API. Use `veo31-lite` explicitly for new calls.

> **Setup:** See [authentication](../_shared/authentication.md). Sign in at [Applications](https://platform.acedata.cloud/console/applications), open **General application** (initialize it if prompted). Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. Make `ACEDATACLOUD_API_TOKEN` available to the assistant process; never paste a key into a prompt.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current Veo pricing](https://platform.acedata.cloud/services/veo?tab=pricing) · [Integration guide (简体中文)](https://platform.acedata.cloud/documents/veo-videos-integration)

## Quick Start

```bash
curl -X POST https://api.acedata.cloud/veo/videos \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"text2video","model":"veo31-lite","prompt":"White ceramic coffee mug on glossy marble counter, top with morning window light. Camera slowly rotates 360 degrees around the mug, pausing briefly at the handle."}'
```

```json
{
  "success": true,
  "task_id": "550e8400-e29b-41d4-a716-446655440000",
  "trace_id": "550e8400-e29b-41d4-a716-446655440001",
  "started_at": 1786281000.123,
  "finished_at": 1786281045.456,
  "elapsed": 45.333,
  "data": [
    {
      "id": "veo-video-01",
      "video_url": "https://cdn.acedata.cloud/veo/veo-video-01.mp4",
      "created_at": "2026-08-09T14:30:00Z",
      "complete_at": "2026-08-09T14:30:45Z",
      "state": "succeeded"
    }
  ]
}
```

This is the public [Veo API](https://platform.acedata.cloud/documents/veo-videos) OpenAPI request/response example, not a call run for this Skill. New calls return their own IDs and media. For a synchronous successful reply, use `data[0].video_url` and save `data[0].id` for follow-up operations.

For async execution, set `async:true` and keep the returned `task_id`. Query `POST /veo/tasks` with `action:"retrieve"` and `id` equal to that original task ID. Missing or empty `finished_at` means pending; keep querying the same ID, never submit generation again merely to poll. After `finished_at` is present, inspect `response.success` and each video's `state`; only successful videos with `state:"succeeded"` are final. Read `response.data[].video_url`, not a top-level task URL. On failure, report the actual `response.error` and trace/task IDs. The source does not supply a matching pending-query example, so none is fabricated here; see [task polling](../_shared/async-tasks.md).

## Models

| Model | Generation | List price per 8-second video |
|-------|------------|------------------------------|
| `veo31-lite` | Veo 3.1 Lite | 0.90 Credits |
| `veo31-fast`, `veo3-fast` | Lite via compatibility ID | 0.72 Credits |
| `veo31`, `veo3` | Lite via compatibility ID | 7.64 Credits for text or frame input |
| `veo31-fast-ingredients` | Lite with 1–3 reference images | 0.72 Credits |

Legacy IDs are deprecated for new integrations but remain accepted; all generate with Veo 3.1 Lite. Omitting `model` still selects `veo3-fast`, not the new Lite price. Legacy IDs submitted with `ingredients2video` retain the 0.72-Credit ingredients price; explicitly selecting `veo31-lite` costs 0.90 Credits for any of the three generation actions. Set `model` explicitly when quoting a price. Retrieving the 1080p version of an existing video is priced separately from generation.

## Workflows

### 1. Text-to-Video

```json
POST /veo/videos
{
  "action": "text2video",
  "prompt": "cinematic aerial shot of the Northern Lights over Iceland",
  "model": "veo31-lite",
  "resolution": "1080p"
}
```

### 2. Image-to-Video

Animate still images into video.

```json
POST /veo/videos
{
  "action": "image2video",
  "prompt": "the scene gently comes to life with wind and subtle motion",
  "image_urls": ["https://example.com/landscape.jpg"],
  "model": "veo31-lite",
  "aspect_ratio": "16:9"
}
```

### 3. Ingredients-to-Video (Multi-Image Blend)

Submit 1–3 images with `ingredients2video`. Lite selects the input mode by count: one image is a first frame, two are first/last frames, and three use multi-image references.

```json
POST /veo/videos
{
  "action": "ingredients2video",
  "image_urls": [
    "https://example.com/img1.jpg",
    "https://example.com/img2.jpg"
  ],
  "model": "veo31-lite"
}
```

### 4. Upscale to 1080p

Convert a previously generated video to full 1080p resolution.

```json
POST /veo/videos
{
  "action": "get1080p",
  "video_id": "your-video-id",
  "model": "veo31-lite"
}
```

## Parameters

| Parameter | Values | Description |
|-----------|--------|-------------|
| `action` | `"text2video"`, `"image2video"`, `"ingredients2video"`, `"get1080p"` | Generation mode |
| `model` | see Models table | Model to use |
| `resolution` | `"720p"`, `"1080p"` | Output resolution (default: 720p) |
| `aspect_ratio` | `"16:9"`, `"9:16"` | Aspect ratio — only valid for `image2video` |
| `image_urls` | array of strings | Reference image URLs — for `image2video` (up to 2) or `ingredients2video` (up to 3) |
| `video_id` | string | Video to upscale — only for `get1080p` |
| `translation` | `true` / `false` | Auto-translate prompt to English (default: false) |

## Gotchas

- Veo 3 and 3.1 models generate **native audio**
- The `get1080p` action uses `video_id` (from a prior generation), not a URL
- `aspect_ratio` is **only valid** for the `image2video` action
- `image_urls` accepts an array — up to 2 images for `image2video`, up to 3 for `ingredients2video`; with Lite, one/two/three images select first-frame/first-last-frame/reference mode respectively
- `veo31-fast-ingredients` **requires** image input — it cannot do text-only generation
- Documented `aspect_ratio` values are only `"16:9"` and `"9:16"`
- `translation: true` auto-translates Chinese or other non-English prompts before sending to Veo
- Task polling uses `id` (not `task_id`) in the `/veo/tasks` request body
- Keep the original task ID. Use the video link from the completed response after the task succeeds. A pending result can be queried again using the same ID.

> **MCP:** `pip install mcp-veo` | Hosted: `https://veo.mcp.acedata.cloud/mcp` | See [all MCP servers](https://github.com/AceDataCloud/Skills/blob/b665ca75de7e0c553fd234c3b9dfe252613247fc/skills/_shared/mcp-servers.md)
