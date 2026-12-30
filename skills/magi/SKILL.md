---
name: magi
description: Generate MAGI-2 videos from text, first and last frames, or reference images, video and audio using Ace Data Cloud. Retrieve existing MAGI tasks by ID.
---

# MAGI-2 video

Generate a 4–30 second 1080p MP4 with optional audio. Treat new task IDs and media URLs as private.

## Get an API key

1. Sign in at [Applications](https://platform.acedata.cloud/console/applications).
2. Open **General application** (initialize it if prompted).
3. Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. Set it locally as `ACEDATACLOUD_API_TOKEN`. Never paste it into a prompt.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current MAGI pricing](https://platform.acedata.cloud/services/magi?tab=pricing)

## Quick Start: text to MP4

Confirm the duration and spending limit before submitting. This four-second request lists at 3.52 Credits (0.88 per output second). The [generation API](https://platform.acedata.cloud/documents/magi-videos) uses a fixed 6-Credit reservation, regardless of duration. Check that the balance and key limit cover the reservation, and budget separately for the duration-based charge, which can exceed the reservation on longer clips. The reservation is not the settled charge. Submit once, save the receipt, and use its new `task_id` for lookup. Check the original task and usage record for the actual result and deduction.

```bash
curl --fail-with-body -sS https://api.acedata.cloud/magi/videos \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" -H 'Content-Type: application/json' \
  -d '{"model":"magi-2","prompt":"A blue paper boat bobs on gentle ripples in a sunlit pond. Static camera. Soft water sounds.","duration":4,"ratio":"16:9","resolution":"1080p","generate_audio":true,"async":true}' \
  -o receipt.json
```

```json
{
  "task_id": "87ca118a-8e70-47d5-afc8-dd32bb22d7b0",
  "trace_id": "fac42a3a-492c-493e-a36b-5b5fe59d0544"
}
```

Poll the same ID using the [shared async workflow](../_shared/async-tasks.md). The JSON below is the completed query for the same public sample as the receipt, with its archived MP4 URL.

```bash
TASK_ID=$(jq -er .task_id receipt.json)
curl --fail-with-body -sS https://api.acedata.cloud/magi/tasks \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" -H 'Content-Type: application/json' \
  -d "$(jq -nc --arg id "$TASK_ID" '{action:"retrieve",id:$id}')"
```

```json
{
  "id": "87ca118a-8e70-47d5-afc8-dd32bb22d7b0",
  "trace_id": "fac42a3a-492c-493e-a36b-5b5fe59d0544",
  "created_at": 1797256000.8075144,
  "finished_at": 1797256299.2300324,
  "response": {
    "success": true,
    "task_id": "87ca118a-8e70-47d5-afc8-dd32bb22d7b0",
    "trace_id": "fac42a3a-492c-493e-a36b-5b5fe59d0544",
    "data": {
      "model": "magi-2",
      "duration": 4,
      "resolution": "1080p",
      "ratio": "16:9",
      "video_url": "https://cdn.acedata.cloud/uploads/magi-2-8511623e626a.mp4"
    }
  }
}
```

A record without `response` is pending. The task guide captured this pending result for a **different** task; no matching pending capture is published for the four-second sample above:

```json
{
  "id": "36307c58-8099-4827-a8ef-9851f7c63841",
  "trace_id": "dd0206d3-55d5-4378-a870-b77d2056c502",
  "created_at": 1797345723.8819134
}
```

Repeat only the query while pending. On `response.success: true`, download `response.data.video_url` before it expires and return the MP4 and task ID. On `false`, report `response.error.code` and `response.error.message`. An empty object means no matching record, not pending. If submission times out, recover the original task before considering another paid request.

## Pick an input mode

- **Text only:** send a nonblank `prompt`. Describe the shot, camera movement and desired sound.
- **Frames:** send `first_frame_url` and optionally `last_frame_url`. Do not send a last frame alone or mix frame fields with reference arrays.
- **References:** combine `image_urls` (up to 10), `video_urls` (up to 5) and `audio_urls` (up to 5). Describe what each reference should contribute, such as appearance, movement or rhythm. Use directly readable HTTPS URLs for media the user may use.

`duration` defaults to 5 and must be an integer from 4 to 30. `ratio` defaults to `16:9`; other choices are `21:9`, `4:3`, `1:1`, `3:4`, `9:16` and `adaptive`. Set `generate_audio: false` for silent output.

## Retrieve existing tasks or choose another delivery mode

If the user already has a task, query it instead of submitting a video. Single lookup accepts either `id` or `trace_id`. For `retrieve_batch`, send either `ids` or `trace_ids` (1–100 entries); `items` preserves order, duplicates and missing entries (`null`). Trace lookup requires the original account and application. Queries are free.

For synchronous generation omit `async` or set it to `false`, and read top-level `data.video_url` on success. An owned HTTPS `callback_url` makes generation asynchronous; save the receipt, deduplicate callback notifications by `task_id` and verify with the original task if needed.

[Generation guide (简体中文)](https://platform.acedata.cloud/documents/magi-videos-integration?lang=zh-CN) · [Task guide (简体中文)](https://platform.acedata.cloud/documents/magi-tasks-integration?lang=zh-CN) · [Generation API](https://platform.acedata.cloud/documents/magi-videos) · [Task API](https://platform.acedata.cloud/documents/magi-tasks)
