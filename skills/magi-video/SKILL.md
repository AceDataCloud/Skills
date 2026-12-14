---
name: magi-video
description: Generate MAGI-2 videos from text, first and last frames, or reference images, video and audio using Ace Data Cloud. Retrieve existing MAGI tasks by ID.
---

# MAGI-2 video

Use the [shared authentication guide](../_shared/authentication.md) to obtain the user's Ace Data Cloud API key. Set `ACEDATACLOUD_API_TOKEN` locally. Treat media URLs and task IDs as private.

1. If given a task ID or trace ID, retrieve that task first. Generation costs 0.88 Credits per output second. For a new video, confirm the requested duration, inputs and any spending limit before submitting. Four seconds costs 3.52 Credits at list price.
2. Select one input mode. For text, describe the shot in `prompt`. For frames, supply `first_frame_url` and optionally `last_frame_url`. For references, pass `image_urls` (up to 10), `video_urls` (5) or `audio_urls` (5). Use HTTPS URLs that the service can read. Keep frame fields and reference arrays in separate requests.
3. Choose an integer `duration` from 4 to 30 seconds (default 5), and a `ratio` from `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16` or `adaptive`. Set `generate_audio: false` for silent output.
4. Submit once. Save the returned `task_id` and `trace_id`. If submission times out, recover the original task before considering a new paid request.

```bash
curl --fail-with-body -sS https://api.acedata.cloud/magi/videos \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" -H 'Content-Type: application/json' \
  -d '{"model":"magi-2","prompt":"A blue paper boat drifts across a pond at sunrise","duration":4,"generate_audio":true,"async":true}'
```

5. Poll the same task using the [shared async workflow](../_shared/async-tasks.md). MAGI's terminal signal is the boolean `response.success`. A record without a response is still processing. An empty object means the lookup found no task. Trace lookup requires the original application and account.

```bash
curl --fail-with-body -sS https://api.acedata.cloud/magi/tasks \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" -H 'Content-Type: application/json' \
  -d "$(jq -nc --arg id "$TASK_ID" '{action:"retrieve",id:$id}')"
```

6. On success, read `response.data.video_url` and `response.data.duration`, deliver the MP4 and task ID, and preserve the file as needed. On failure report `response.error`. For multiple tasks send `{"action":"retrieve_batch","ids":[...]}` with 1–100 IDs. Preserve the order, including missing items (`null`). Queries are free.

[Four-second example MP4](https://cdn.acedata.cloud/uploads/magi-2-8511623e626a.mp4) · [Generation reference](https://platform.acedata.cloud/documents/magi-videos) · [Task reference](https://platform.acedata.cloud/documents/magi-tasks)
