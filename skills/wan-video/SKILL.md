---
name: wan-video
description: Generate or edit Wan videos through AceDataCloud. Use for text-to-video, animating frames, continuing or editing clips, or creating with reference media. Supports legacy Wan 2.6, Reference Flash, Wan 2.7, Wan 3 and HappyWan.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
compatibility: Requires ACEDATACLOUD_API_TOKEN in .env file (see _shared/authentication.md). Optionally pair with mcp-wan for tool-use.
---

# Wan Video Generation

Generate AI videos through AceDataCloud's Wan (Alibaba) API.

> **Setup:** See [authentication](https://github.com/AceDataCloud/Skills/blob/b665ca75de7e0c553fd234c3b9dfe252613247fc/skills/_shared/authentication.md) for token setup.

## Quick Start

```bash
curl -X POST https://api.acedata.cloud/wan/videos \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action": "text2video", "prompt": "a dolphin jumping through ocean waves at golden hour", "model": "wan2.6-t2v", "async": true}'
```

> **Async:** See [async task polling](https://github.com/AceDataCloud/Skills/blob/b665ca75de7e0c553fd234c3b9dfe252613247fc/skills/_shared/async-tasks.md). Save the returned task ID and query that same ID until the task finishes.

```bash
curl -X POST https://api.acedata.cloud/wan/tasks \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"retrieve","id":"<task_id from above>"}'
```

Use the video link from a completed and successful response.

## Models

| Model | Type | Best For |
|-------|------|----------|
| `wan2.6-t2v` | Text-to-Video | Creating video from text description |
| `wan2.6-i2v` | Image-to-Video | Animating a still image into video |
| `wan2.6-r2v` | Reference Video-to-Video | Character extraction and transfer from reference video |
| `wan2.6-i2v-flash` | Image-to-Video (Fast) | Quick image-to-video generation |
| `wan2.6-r2v-flash` | Reference Flash | Generate from reference images or videos |
| `wan2.7-t2v` | Text-to-Video | Generate from a prompt, optionally with driving audio |
| `wan2.7-i2v` | Image-to-Video / Continuation | Animate frames or continue a source clip |
| `wan2.7-r2v` | Reference-to-Video | Generate from reference images or videos, optionally with a first frame |
| `wan2.7-videoedit` | Video Edit | Edit a source clip and optionally preserve its sound |
| `wan3.0-video` | All-in-One | Text, frames, reference media, files, and public links |
| `happywan` | All-in-One | Text, frames, multimodal references, editing and extension up to 45 seconds |
| `wan3.0-video-prime` | Wan 3 Prime | Wan 3 inputs with actual serving-tier billing |
| `happywan-prime` | HappyWan Prime | HappyWan inputs with separate reference-video input/output rates |

## Workflows

### 1. Text-to-Video

```json
POST /wan/videos
{
  "action": "text2video",
  "prompt": "a time-lapse of flowers blooming in a meadow",
  "model": "wan2.6-t2v",
  "resolution": "720P",
  "duration": 5
}
```

### 2. Image-to-Video

Animate a still image into a video clip.

```json
POST /wan/videos
{
  "action": "image2video",
  "prompt": "gentle wind blows through the scene",
  "model": "wan2.6-i2v",
  "image_url": "https://example.com/landscape.jpg",
  "resolution": "720P",
  "duration": 5
}
```

### 3. Image-to-Video (Flash)

Faster image-to-video generation with reduced latency.

```json
POST /wan/videos
{
  "action": "image2video",
  "prompt": "camera slowly pans across the landscape",
  "model": "wan2.6-i2v-flash",
  "image_url": "https://example.com/scene.jpg"
}
```

### 4. Reference Video Transfer

Extract characters or timbres from a reference video and transfer them into a new generation.

```json
POST /wan/videos
{
  "action": "text2video",
  "prompt": "the character walks through a futuristic city at night",
  "model": "wan2.6-r2v",
  "reference_video_urls": ["https://example.com/reference.mp4"]
}
```

### 5. Multi-Cut Editing

Generate a video with multiple shots rather than a single continuous take.

```json
POST /wan/videos
{
  "action": "text2video",
  "prompt": "a chef preparing a meal in a busy kitchen",
  "model": "wan2.6-t2v",
  "shot_type": "multi",
  "duration": 10
}
```

### 6. Video with Audio

Enable audio generation alongside the video.

```json
POST /wan/videos
{
  "action": "text2video",
  "prompt": "ocean waves crashing on a rocky shore",
  "model": "wan2.6-t2v",
  "audio": true
}
```

## Wan 2.6 parameters

| Parameter | Required | Values | Description |
|-----------|----------|--------|-------------|
| `action` | Yes | `"text2video"`, `"image2video"` | Action type |
| `prompt` | Yes | string | Scene description |
| `model` | Yes | `"wan2.6-t2v"`, `"wan2.6-i2v"`, `"wan2.6-r2v"`, `"wan2.6-i2v-flash"` | Model |
| `image_url` | For image2video | string | Source image URL (required for image-to-video) |
| `negative_prompt` | No | string (max 500 chars) | Content to exclude from generation |
| `reference_video_urls` | For r2v | array of strings | Reference videos for character/timbre extraction |
| `shot_type` | No | `"single"`, `"multi"` | Continuous shot or multi-cut editing |
| `audio` | No | boolean | Enable audio in the generated video |
| `audio_url` | No | string | Reference audio URL |
| `resolution` | No | `"480P"`, `"720P"`, `"1080P"` | Output resolution (default: 720P) |
| `size` | No | string | The size of the generated video |
| `duration` | No | `5`, `10`, `15` | Video duration in seconds |
| `prompt_extend` | No | boolean | Enable LLM-based prompt rewriting |
| `callback_url` | No | string | Async webhook notification URL |

## Gotchas

- `image_url` is **required** for `wan2.6-i2v` and `wan2.6-i2v-flash` models
- `reference_video_urls` is used only with `wan2.6-r2v` for character/timbre transfer
- `negative_prompt` has a maximum length of 500 characters
- Legacy Wan 2.6 durations are 5, 10, or 15 seconds; Reference Flash, Wan 2.7, Wan 3 and HappyWan use the separate limits below
- Default resolution is 720P; use 1080P for higher quality at increased cost
- `shot_type: "multi"` produces multi-cut edits rather than a single continuous shot

> **MCP:** `pip install mcp-wan` | Hosted: `https://wan.mcp.acedata.cloud/mcp` | See [all MCP servers](https://github.com/AceDataCloud/Skills/blob/b665ca75de7e0c553fd234c3b9dfe252613247fc/skills/_shared/mcp-servers.md)


## Wan 2.7 and Wan 2.6 Reference Flash

Send `POST /wan/videos` with the exact `model`; omit legacy `action`, `image_url` and `reference_video_urls`. Each `media` entry uses `type` and `url`; use URLs the service can read and the user is authorized to use. These five models use `720P` (default) or `1080P`.

| Model | Inputs | Duration in seconds |
| --- | --- | --- |
| `wan2.7-t2v` | Nonempty `prompt`; optional `audio_url`; no `media` | 2–15 |
| `wan2.7-i2v` | A `first_frame` with optional `last_frame` and `driving_audio`; for continuation use `first_clip` instead, with optional `last_frame` | 2–15 |
| `wan2.7-r2v` | Nonempty `prompt` and 1–5 `reference_image` or `reference_video` entries combined; optional additional `first_frame`. A reference item may include `reference_voice` (audio URL). | 2–10 with reference video; otherwise 2–15 |
| `wan2.7-videoedit` | Exactly one `video` (2–10 seconds), up to four `reference_image` entries, and a prompt describing the edit. Use `audio_setting: "origin"` to retain source audio. | Omit or send `0` to keep the original length; 2–10 to trim |
| `wan2.6-r2v-flash` | Nonempty `prompt` and 1–5 `reference_image` or `reference_video` entries combined, at most three videos; `audio` selects the audio tier | 2–10 |

```json
{
  "model": "wan2.7-videoedit",
  "prompt": "Soften the lighting to match a cloudy morning",
  "media": [{"type":"video","url":"https://example.com/source.mp4"}],
  "duration": 0,
  "audio_setting": "origin",
  "async": true
}
```

Save `task_id` and poll that same ID through `POST /wan/tasks`. Wait for `finished_at` and `response.success: true` before returning `response.data.video_url`; on failure read `response.error` rather than resubmitting. Check [current pricing](https://platform.acedata.cloud/services/wan?tab=pricing) first. Reference-video inputs and editing can add billable input seconds to output seconds. Flash rates also depend on `audio`; an edit that keeps its length may be estimated using up to 10 output seconds. For Credits, inspect the returned `usage.billable_video_seconds` and actual `cost`; fixed wallet payments settle at the confirmed quote. See the [video integration guide (简体中文)](https://platform.acedata.cloud/documents/wan-videos-integration?lang=zh-CN).

## Wan 3 All-in-One

`wan3.0-video` and `wan3.0-video-prime` infer the workflow from `media`; omit the Wan 2.6 `action` field. Each media item uses `type` and `url`. Supported types are `first_frame`, `last_frame`, `reference_image` (up to 10), `reference_video` (up to 5, 15 seconds total), `reference_audio` (up to 5, 15 seconds total), `file`, and `link`. The Wan 3 request accepts at most 10 media items total. Frame mode cannot be mixed with reference/file/link mode.

```json
POST /wan/videos
{
  "model": "wan3.0-video",
  "prompt": "Use image 1 to create a cinematic product video",
  "media": [{"type":"reference_image","url":"https://cdn.acedata.cloud/r9vsv9.png"}],
  "resolution": "720P",
  "ratio": "16:9",
  "duration": 5,
  "audio": true,
  "async": true
}
```

Wan 3 supports 2–30 seconds or `-1` automatic duration. Poll with the existing `/wan/tasks` endpoint.

## HappyWan Standard

Submit `POST /wan/videos` with a prompt and the exact `happywan` model; omit `action`.

```json
POST /wan/videos
{
  "model": "happywan",
  "prompt": "The camera smoothly follows an orange cat along a windowsill",
  "resolution": "480P",
  "duration": 2,
  "async": true
}
```

Save the returned `task_id` and poll `POST /wan/tasks` with `{"action":"retrieve","id":"YOUR_TASK_ID"}` using that same ID until `finished_at` is nonempty. Check `response.success` before using the completed task's `response.data.video_url`; pending acceptance is not success. On failure, report the actual error instead of automatically submitting again. The source has no matching HappyWan submission/pending/completed response examples; do not invent them.

- Choose `480P`, `720P` or `1080P` (HappyWan default). Duration is an integer from 2–45, or `-1`/omitted for automatic duration. HappyWan Prime uses these same limits, not Wan 3's 30-second maximum.
- Request the final image with `return_last_frame:true` and read `response.data.last_frame_url` when returned. Use `output_format:"mp4"` (default) or `"mov"`.
- Each `media` item uses `type` and `url`. Use either one `first_frame` and optional one `last_frame`, or reference media. Reference limits are 50 images, 10 videos and 10 audio clips, with 45 seconds total for each of video and audio. At most 70 items are allowed. `file` and `link` are specific to Wan 3.
- `reference_task_type` defaults to `auto` for text/frame generation. For reference generation choose `reference`. For `edit`, supply reference video with `duration:-1` and `ratio:"adaptive"`. For `extend`, supply reference video with `ratio:"adaptive"` and describe the direction of extension in the prompt.
- HappyWan supports `ratio:"21:9"`; Wan 3 does not. HappyWan does not accept `seed`. Its prompt limit is 25,000 characters; do not apply these exceptions to Wan 2.6 or Wan 3.
- Reference video input and successful output both contribute billable seconds; image and audio input do not add video seconds. HappyWan Prime prices input and output separately.

## Prime models

Send `model: "happywan-prime"` with HappyWan inputs or `model: "wan3.0-video-prime"` with Wan 3 inputs.
HappyWan Prime bills reference-video input and generated output at separate rates.
Wan 3 Prime uses the actual public serving tier reported in `usage.served_model`: `wan3.0-video` or `wan3.0-video-prime`. Retrieve the original task ID for the final usage and task `cost`; do not assume every Prime request was served at the accelerated tier or calculate charges from the requested duration alone. Inspect returned `input_video_duration`, `output_video_duration` and `billable_video_seconds` when present.

Check [current Wan pricing](https://platform.acedata.cloud/services/wan?tab=pricing) before submission. Reference USD comparisons depend on the selected Credits package and are not the account's final charge. See the [public integration guide (简体中文)](https://platform.acedata.cloud/documents/wan-videos-integration).
