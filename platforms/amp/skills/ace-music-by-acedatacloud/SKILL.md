---
name: ace-music-by-acedatacloud
description: Use ACE Music tools to create songs from a prompt or custom lyrics, import reference assets, upload reference audio, cover or blend owned tracks, and retrieve original task results.
license: Apache-2.0
---

# ACE Music

Use `acemusic_list_models` and `acemusic_get_capabilities` for discovery. A song request creates two candidate tracks. Use `acemusic_generate_music` for an idea or `acemusic_generate_custom_music` when the user provides a title, lyrics and style. The default is `acemusic-v1.1` and `acemusic-v1` also supports ordinary generation. Create separate lyrics with `acemusic_generate_lyrics` when requested.

For reference work, `acemusic_upload_audio` imports one publicly accessible HTTPS MP3 as a separately priced operation. Use `acemusic_cover_audio` for one owned platform audio ID, or `acemusic_mashup_audio` for two or three distinct compatible owned audio IDs. These operations use `acemusic-v1.1` with lyrics and style. An audio ID identifies a track in the completed task; a task ID identifies the request. Confirm the user's intended action and consult [current pricing](https://platform.acedata.cloud/services/acemusic) before spending.

Save the original task ID and call `acemusic_get_task` until that task finishes. Batch lookup and history are available through `acemusic_get_tasks_batch` and `acemusic_list_tasks`. Authenticated task queries are free. For `succeeded`, return completed tracks and their URLs. For `partial_failed`, identify surviving tracks and report the partial result. For `failed`, report the error. For `submission_unknown`, stop automatic polling, inspect `response.error`, and retain the original task and trace IDs for support. Do not resubmit. If no task ID arrived, check task history before taking further action.

Use `acemusic_upload_asset` with `type: "midi"`, `"image"` or `"video"` and a readable HTTPS URL. Images can be PNG, JPEG or WebP. Poll the original import task, then pass its `response.data.id` and `response.data.type` as `asset_id` and `asset_type` to `acemusic_generate_music` in v1.1 idea mode. Free tools `acemusic_get_asset` and `acemusic_list_assets` retrieve owned metadata and history. Reuse an available image ID across song tasks; reimport the original image and use the new ID if it expires. Import and generation are separately priced.

For custom generation, cover or mashup, trim `style` to at most 1000 Unicode code points. In v1.1, use `style_influence` (integer 1–100, default 80) only if the connected tool exposes it. It controls text style separately from `audio_influence`. Check the connected schema for three-track mashups and image inputs too; use the [public API workflow](https://platform.acedata.cloud/documents/acemusic-assets-integration?lang=zh-CN) if the installed tool does not expose the requested input.
