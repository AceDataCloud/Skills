---
name: ace-music
description: Generate ACE Music songs and lyrics through AceDataCloud. Use for idea-to-song generation, custom lyrics and musical style, MP3 uploads, covers, two- or three-source mashups, MIDI, image or video reference assets, or checking original tasks. Supports acemusic-v1.1 and acemusic-v1.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
---

# ACE Music

Create a song group from an idea or supplied lyrics. Read [authentication](../../README.md#api-key) for credential setup and account access. Check the caller's [current service price](https://platform.acedata.cloud/services/024e09b4-52cf-5e98-a91a-efedf43104c4) before submitting. Lyrics generation is a separate priced operation; task lookup is free and authenticated.

## Choose a workflow

- Use **idea mode** for a song concept, mood, style, instruments or language.
- Use **custom mode** when the user supplies lyrics or wants to edit generated lyrics first.
- Call the lyrics assistant only when the user needs lyrics; do not add an extra lyrics request to every music generation.

Models are `acemusic-v1.1` (default) and `acemusic-v1`. One generation, cover or mashup task targets two MP3 candidates. Upload imports one track as a separate priced operation. Each candidate has its own title, lyrics, style, duration, audio URL and optional cover. Describe observed results without promising a fixed duration or quality relative to another model.

### Idea mode

```bash
curl --request POST https://api.acedata.cloud/acemusic/audios \
  --header "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"action":"generate","model":"acemusic-v1.1","custom":false,"prompt":"A warm folk song about returning home, acoustic guitar and gentle vocals","async":true}'
```

Save the returned platform `task_id` immediately. An accepted task is not a finished song.

### Custom lyrics

```json
{
  "action": "generate",
  "model": "acemusic-v1.1",
  "custom": true,
  "title": "The Road Home",
  "lyric": "[Verse]\nThe evening lights are calling\n[Chorus]\nEvery road leads me home",
  "style": "Warm acoustic folk, gentle vocals",
  "async": true
}
```

Send this JSON to `POST /acemusic/audios`. The platform field is **`lyric`**, singular. Section markers such as `[Verse]`, `[Chorus]`, `[Bridge]` and `[Outro]` can express song structure. Do not copy Suno-specific fields, limits or actions into this request.

### Import a reference, cover or mashup

Use `POST /acemusic/audios` for each explicit operation. Check current pricing before submission; do not add a paid upload automatically when the user asks for a cover.

| Action | Required fields | Optional fields |
| --- | --- | --- |
| `upload` | `audio_url`: public HTTPS MP3 audio the user owns or may use | `name`, caller-owned `audio_id` anchor, `async`, `callback_url` |
| `cover` | `audio_id`, `lyric`, `style`; model `acemusic-v1.1` | `title`, `audio_influence` 1–100 (default 60), `async`, `callback_url` |
| `mashup` | Two or three distinct `mashup_audio_ids`, `lyric`, `style`; model `acemusic-v1.1` | Same as cover |

Use the platform **audio ID** in a successful task's `response.data`, not its group `task_id`. Sources must belong to the caller and be compatible for reference use. The service validates them; on an incompatibility error, report it without changing sources or importing again. An upload's optional `audio_id` anchors it to an existing owned source for subsequent reference use. Query the returned upload task until its single track succeeds before selecting it.

```json
{
  "action": "cover",
  "model": "acemusic-v1.1",
  "audio_id": "OWNED_PLATFORM_AUDIO_ID",
  "lyric": "[Verse]\nAn original lyric supplied by the user",
  "style": "Warm acoustic folk",
  "audio_influence": 60,
  "async": true
}
```

For a mashup, change `action` to `mashup` and replace `audio_id` with `"mashup_audio_ids":["OWNED_AUDIO_A","OWNED_AUDIO_B"]`. Every submission has its own task ID; poll that same ID. Complete two-track generation groups and successful single-track imports are billed under the current service rules; final failed/partial generation groups and failed imports are free.

### Import or retrieve a reference asset

Use the caller's General application or ACE Music application key. MIDI, PNG/JPEG/WebP images and video support both import and v1.1 idea generation. To use an existing asset, start with a free lookup. Reuse an available image ID across song tasks; if it expires, reimport the original image and use the new ID. A new asset import and a new song generation are separate priced requests.

| Operation | Endpoint | JSON body |
| --- | --- | --- |
| Import | `POST /acemusic/assets` | `{"action":"upload","type":"midi","url":"https://example.com/melody.mid","name":"Chorus","async":true}` |
| Read asset | `POST /acemusic/assets` | `{"action":"retrieve","id":"PLATFORM_ASSET_ID"}` |
| List asset history | `POST /acemusic/assets` | `{"action":"retrieve","page":1,"page_size":20}` |
| List image assets | `POST /acemusic/assets` | `{"action":"retrieve","type":"image","page":1,"page_size":20}` |

Use a public HTTPS URL for a file the user may use. For a new import, send `type` as `midi`, `image` or `video`. If an import or generation request is interrupted, look up its original task rather than submitting again. If the import is asynchronous, query `/acemusic/tasks` with its original task ID. On success, use the asset's `response.data.id` and `response.data.type` from the task. Free asset detail returns an object in `data`; free history returns `items` and `count`. Expired assets can appear in history. Choose an available item for new generation.

Send the asset ID and type together to the existing idea generator. Replace the ID and prompt for the user's request:

```json
{
  "action": "generate",
  "model": "acemusic-v1.1",
  "custom": false,
  "prompt": "Make an acoustic folk song from this melody",
  "asset_id": "PLATFORM_ASSET_ID",
  "asset_type": "midi",
  "async": true
}
```

The example targets `POST /acemusic/audios` and returns a new song task. MIDI guides the melody. Images and videos guide the subject or mood of the song. Wait for the complete two-track result using that song task ID.

### Lyrics assistant

Send `POST /acemusic/lyrics` with `{"prompt":"A song about returning home","style":"Warm folk"}`. The response includes a title and text in `data`. Show or edit those lyrics, then submit a separate custom music task only when requested.

## Retrieve the original task

Read [async task guidance](../../README.md#task-recovery), with these ACE Music group-state rules taking precedence over generic URL-based completion checks:

```bash
curl --request POST https://api.acedata.cloud/acemusic/tasks \
  --header "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"action":"retrieve","id":"ORIGINAL_TASK_ID"}'
```

Query the same ID roughly every 10 seconds within a bounded wait. The persisted result is in `response`; look at the **group state** and each candidate. A nonempty URL does not prove that the entire group has completed.

- `succeeded` / `complete` / `completed`: present the final audio URLs, title, lyrics and duration.
- `partial_failed`: terminal; retain any successful candidate and report that the other candidate failed. Do not silently label the group fully successful.
- `failed` / `error` / cancellation: stop, report the error and retain task/trace IDs.
- `submission_unknown`: stop automatic polling. Read `response.error`, keep the original task and trace IDs and contact support. Do not resubmit.
- Processing or media delivery: continue querying the same task; on client wait timeout, keep its identity for later recovery.
- Submission times out before a task ID arrives: check task history or contact support. Do not automatically resubmit.

For batches use `{"action":"retrieve_batch","ids":["TASK_A","TASK_B"]}`. History uses `{"action":"list","limit":20,"offset":0}`. Credentials and task ownership still apply when the account balance is zero. Audio and asset requests with an HTTPS `callback_url` notify on final results and on `submission_unknown`. Read callback `error` and deduplicate by `(task_id, status)`.

## Supported boundary

The API supports generation, lyrics, explicit URL upload, cover and two- or three-source mashup. For custom generation, cover and mashup, trim `style` to at most 1000 Unicode code points. In v1.1, `style_influence` (integer 1–100, default 80) controls text style separately from `audio_influence`. Check the connected tool schema before using the new inputs. Continuation, voices, stems, WAV export, MIDI export, video export and pure-instrumental controls are not part of this contract. Do not infer support from similarly named Suno or Producer parameters.

The companion MCP tools are `acemusic_upload_asset`, `acemusic_get_asset`, `acemusic_list_assets`, `acemusic_generate_music`, `acemusic_generate_custom_music`, `acemusic_upload_audio`, `acemusic_cover_audio`, `acemusic_mashup_audio`, `acemusic_generate_lyrics`, `acemusic_get_task`, `acemusic_get_tasks_batch`, `acemusic_list_tasks`, `acemusic_list_models` and `acemusic_get_capabilities`. The `mcp-acemusic` package and hosted endpoint are release targets; verify publication before recommending installation. API, package and hosted availability are separate checks.
