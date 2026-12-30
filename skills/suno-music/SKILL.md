---
name: suno-music
description: Suno music by Ace Data Cloud. Generate songs, instrumental music and lyrics, check audio availability or cloned-voice availability, extend tracks, create covers and edit multitrack Studio projects. Use when the user asks for Suno music or song generation.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "1.0"
compatibility: Requires ACEDATACLOUD_API_TOKEN in the agent process environment and HTTPS access to api.acedata.cloud. See README.md for installation and key setup.
---

# Suno by Ace Data Cloud

Generate AI-powered music through AceDataCloud's Suno API.

## Install and connect from skills.sh

This integration is maintained by **Ace Data Cloud**; it is not an official Suno publisher listing. Install only this Skill with `npx skills add acedatacloud/skills --skill suno-music --yes`, or use the [public skills.sh page](https://skills.sh/acedatacloud/skills/suno-music). Keep the slug `suno-music` when selecting it.

Read the [illustrated first-run guide](README.md) ([简体中文](readme.zh-CN.md)) for registration, **Applications → General application**, API key access and price checks, and the environment variable location for your coding agent. For skills.sh installations, use this guide; any ClawHub-specific setup applies only to OpenClaw. The shared references linked here are online because focused installs do not include sibling `_shared/` folders.

## ClawHub / OpenClaw setup

1. Already installed from skills.sh? Continue at step 2. For a coding agent, install with `npx skills add acedatacloud/skills --skill suno-music --yes` ([installation and first run](https://github.com/AceDataCloud/Skills#first-run-from-skillssh)). For OpenClaw, use `clawhub install @acedatacloud/suno` and check that the ClawHub publisher is **@acedatacloud**.
2. Sign in at [AceDataCloud → Applications](https://platform.acedata.cloud/console/applications), open **General application**, and check Suno access, balance, and current pricing. Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests. Copy the key value without `Bearer `; a `platform-...` management token is not a service API key.
3. If you enable **Allowed APIs** restrictions, include `/suno/audios` and `/suno/tasks`. Advanced workflows below may call additional routes.
4. For a coding agent or direct command, export `ACEDATACLOUD_API_TOKEN="your_api_key_here"` in the environment of the process that runs the Skill; project `.env` loading is agent-specific. For OpenClaw, put `ACEDATACLOUD_API_TOKEN=your_api_key_here` in `~/.openclaw/.env` on the Gateway host, then restart the Gateway and start a new session. Never put the key in a prompt or commit an `.env` file.
5. Run the **Quick Start** below. If it returns a task ID, query that same task until it finishes; do not submit a second billable generation just to check progress.

[Illustrated key setup, first run, and troubleshooting](https://github.com/AceDataCloud/Skills#first-run-with-clawhub-and-openclaw) · [Detailed API key guide](https://platform.acedata.cloud/documents/platform-credential-create)

If you came from skills.sh, use [Applications for this first run](https://platform.acedata.cloud/console/applications?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen). Check the current price before generating music.

## Quick Start

Check [current Suno pricing](https://platform.acedata.cloud/services/suno?tab=pricing) and obtain authorization before this billable synchronous request:

```bash
curl -X POST https://api.acedata.cloud/suno/audios \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"generate","model":"chirp-v6","prompt":"A song for Christmas"}'
```

```json
{
  "success": true,
  "task_id": "c409f30d-4b2f-4ad9-8ae7-f394e367713d",
  "data": [
    {
      "id": "15b56d7a-1ad1-4dc6-bc74-79b102caceeb",
      "title": "Room for One More Chair",
      "audio_url": "https://cdn.acedata2.cloud/suno/15b56d7a-1ad1-4dc6-bc74-79b102caceeb.mp3",
      "model": "chirp-v6",
      "state": "succeeded",
      "duration": 231.96
    },
    {
      "id": "555bf85a-907c-4573-b6f3-e816c04aabb9",
      "title": "Always Room for More",
      "audio_url": "https://cdn.acedata2.cloud/suno/555bf85a-907c-4573-b6f3-e816c04aabb9.mp3",
      "model": "chirp-v6",
      "state": "succeeded",
      "duration": 231.2
    }
  ]
}
```

Terminal response excerpt from the [public integration guide (简体中文)](https://platform.acedata.cloud/documents/suno-audios-integration), with other fields omitted. No generation was run for this Skill update; new calls return their own IDs and media. Play the returned `data[].audio_url` and retain each song's `data[].id` for follow-up operations, not the task ID.

For asynchronous submission, set `async:true` or a callback URL. Save the returned `task_id` and poll `POST /suno/tasks` with `{"id":"<task_id>"}` every 3–5 seconds. The query returns the task directly: missing or empty `finished_at` means pending; after it is set, inspect `response.success` and read final audio from `response.data`. Do not resubmit generation to check progress. See the [task guide (简体中文)](https://platform.acedata.cloud/documents/suno-tasks-integration).

## Available Models

| Model | Best For |
|-------|---------|
| `chirp-v6` | Default; general creation and finished songs |
| `chirp-v6-wild` | Experimental styles and creative exploration |
| `chirp-v6-mini` | Fast iteration and drafts |
| `chirp-v6.1` | Clearer vocals and more control |
| `chirp-v6.1-wild` | Explore styles and arrangements |

Older public aliases remain accepted for compatibility but are deprecated for new integrations: `chirp-v5-5`, `chirp-v5`, `chirp-v4-5-plus`, `chirp-v4-5`, `chirp-v4`, `chirp-v3-5`, `chirp-v3-0`. Prefer V6 for new requests; never silently change a user's selected model.

## Audio availability precheck (Beta)

Before extending or covering an existing song, optionally check `POST /suno/availability`. Use the song's `audio_id` UUID from a completed Suno task, not a `task_id`. Use the same AceDataCloud service Bearer token and include `/suno/availability` in **Allowed APIs** if the key is restricted. The check currently costs 0 Credits; it does not submit a generation.

```bash
curl -X POST https://api.acedata.cloud/suno/availability \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"audio_id":"33333333-3333-4333-8333-333333333333"}'
```

Replace the example UUID with the actual song ID. For a voice check, instead send `{"persona_id":"33333333-3333-4333-8333-333333333333"}` with the actual voice-creation UUID, using the original application, caller identity and a creation channel that supports voice lookup. Send exactly one of `audio_id` or `persona_id`, not both, and omit `async`, `model`, and action fields. The endpoint returns synchronously, even though its response includes `task_id`; do not poll `/suno/tasks` for this check.

- HTTP 200 with `success=true`, the checked `data.id`, and `data.available=true` means positive evidence on the current channel at check time. It is not a guarantee that a later extension, cover or other operation will succeed; availability can change before that operation.
- For a private cloned voice created through `/suno/voices`, verified ownership and an offline creation account can return HTTP 200 with `data.available=false`. Mark that voice currently unavailable and recheck later; do not generate with it or silently substitute another voice.
- Song checks return only positive availability or an error, never `data.available=false`. HTTP 503 `availability_unknown` means unknown, not unavailable, including missing resources, missing creation-channel records, timeouts, or an offline public singer-style creation account. Do not turn this error into `false` or a definitive rejection.
- HTTP 400 means an invalid UUID, missing/both IDs, or a voice-only request on an audio-only channel; HTTP 401 means a missing or invalid token; HTTP 429 means rate limiting. HTTP 500 and other service failures are errors, not a negative availability result. Preserve returned `error.code` and `error.message`, plus `task_id` and `trace_id` for troubleshooting, never the token.

After the check, submit a follow-up operation only with the user's authorization and follow its normal task-polling rules. Do not automatically retry a paid operation or silently switch models in response to a precheck result.

## Core Workflows

### 1. Quick Generation (Inspiration Mode)

Generate a song from a text description. Suno creates lyrics, style, and music automatically.

```json
POST /suno/audios
{
  "prompt": "an upbeat electronic track about the future of AI",
  "model": "chirp-v6",
  "instrumental": false
}
```

### 2. Custom Generation (Full Control)

Provide your own lyrics, title, and style for precise control.

```json
POST /suno/audios
{
  "custom": true,
  "lyric": "[Verse]\nCode is poetry in motion\n[Chorus]\nWe build the future tonight",
  "title": "Digital Dreams",
  "style": "Synthwave, Electronic, Dreamy",
  "model": "chirp-v6",
  "vocal_gender": "f"
}
```

### 3. Extend a Song

Continue an existing song from a specific timestamp with new lyrics. `extend` and `upload_extend` require a source `audio_id` and `continue_at > 0`; fractional seconds such as `30.792` are preserved without rounding. Lyrics and style guide only the new section after that boundary, not the earlier song. Do not send an extra `persona_id` for extension. Audition the completed extension before `concat`: it may already include preceding source audio, so concatenating blindly can duplicate it.

```json
POST /suno/audios
{
  "action": "extend",
  "model": "chirp-v6",
  "custom": true,
  "audio_id": "existing-audio-id",
  "lyric": "[Bridge]\nNew section lyrics here",
  "continue_at": 120.0,
  "style": "Same style as original"
}
```

### 4. Cover / Remix

Create a new version of an existing song in a different style.

```json
POST /suno/audios
{
  "action": "cover",
  "audio_id": "existing-audio-id",
  "style": "Jazz, Acoustic, Mellow"
}
```

#### Cover with a specified voice

Use `persona_id` to select a singer style or cloned voice for `generate`, `cover`, or `upload_cover`. `vocal_gender` is not required and cannot replace a voice ID; voice similarity depends on the reference and result.

For a private voice created through `/suno/voices`, use this sequence with recordings the user is authorized to use. Keep voice creation, original-song upload, and cover on the same service channel.

1. Reuse the voice's actual `persona_id`, or create a voice from a publicly accessible, clean single-speaker recording and save the returned `data.persona_id`:

```json
POST /suno/voices
{
  "audio_url": "HTTPS_VOICE_REFERENCE_URL",
  "name": "My Voice"
}
```

2. Upload the original song with that same `persona_id` to associate the song with the private voice. This field works only with `mode: "standard"` (the default), never `mode: "enhanced"`:

```json
POST /suno/upload
{
  "audio_url": "HTTPS_ORIGINAL_SONG_URL",
  "mode": "standard",
  "persona_id": "PERSONA_ID"
}
```

3. After upload succeeds, use its returned `data.audio_id` with the same `persona_id` for the cover. Do not reuse an older audio ID that was not associated with this private voice:

```json
POST /suno/audios
{
  "action": "upload_cover",
  "model": "chirp-v6",
  "audio_id": "VOICE_LINKED_UPLOAD_AUDIO_ID",
  "persona_id": "PERSONA_ID",
  "custom": true,
  "instrumental": false,
  "lyric": "[Verse]\nOriginal lyrics to sing",
  "async": true
}
```

Poll the cover's original task via `/suno/tasks` to terminal success using the audio clip-state rule below; an upload result or preview URL is not a finished cover. Include `/suno/voices` and `/suno/upload` in **Allowed APIs** when needed, alongside `/suno/audios` and `/suno/tasks`.

### 5. Full Song Creation Workflow

For best results follow this multi-step workflow:

1. **Generate lyrics** — `POST /suno/lyrics` with a topic/prompt
2. **Optimize style** — `POST /suno/style` to refine style description
3. **Generate music** — `POST /suno/audios` with `model:"chirp-v6"`, `custom:true`, lyrics + style
4. **Poll if async** — `POST /suno/tasks` with `id` (or `ids` for batch) until `finished_at` is set, then require `response.success=true`
5. **Optional: Extend** — Use extend action to add more sections
6. **Optional: Concat** — Audition the extension first; merge only if a separate segment needs it
7. **Optional: Export** — Get MP3, WAV or MP4; MIDI requires a completed `all_stems` output ID first. Follow the auxiliary procedures below.

## Available Actions

| Action | Description |
|--------|-------------|
| `generate` | Generate from prompt (default) |
| `extend` | Continue an existing audio from a timestamp |
| `upload_extend` | Upload external audio, then extend it |
| `upload_cover` | Upload external audio, then create a cover |
| `concat` | Concatenate extended segments into one track |
| `cover` | Copy the style of an existing audio |
| `artist_consistency` | Generate in a custom singer's style |
| `artist_consistency_vox` | Artist consistency with vocal focus |
| `stems` | Separate a track into stems |
| `all_stems` | Separate into all available stems |
| `replace_section` | Replace a specific time range in a song |
| `underpainting` | Add accompaniment to an uploaded song |
| `overpainting` | Add vocals to an uploaded song |
| `remaster` | Remaster an existing audio |
| `mashup` | Blend multiple audio IDs together |
| `samples` | Add samples to an uploaded song |
| `inspo` | Generate from 1–4 complete reference audio URLs |
| `add_stem` | Generate a specified instrument or vocal track for source audio |
| `extract_stem` | Extract a specified stem and its complementary version |
| `sounds` | Generate a one-shot or looping sound effect |
| `adjust_speed` | Change playback speed, optionally preserving pitch |

### Select action-specific inputs

- Source `audio_id` is required for extension, covers, concat, stems/all_stems, section replacement, underpainting/overpainting, remaster, samples, adding/extracting a stem, and speed adjustment. `mashup` needs at least two `mashup_audio_ids` instead.
- `persona_id` is a voice ID, not a song ID. `artist_consistency` and `artist_consistency_vox` require it and may also take the source song's `audio_id`; `generate`, `cover`, and `upload_cover` can use it. Extra voice IDs are not used by `extend` or `upload_extend`. Voice support on `mashup` and `inspo` depends on the selected service channel; do not promise it for other actions.
- For `/suno/audios` `replace_section`, supply `audio_id`, nonnegative `replace_section_start`, and `replace_section_end` greater than the start and no later than the source duration. Use local new lyrics for the selected interval in `lyric`, preferably the same text in `prompt`; neither field needs full-song lyrics. See the section replacement procedure below. Optional `negative_tags` excludes styles. Default `replace_section_result_mode="full_song"` returns two assembled songs; `"candidates"` returns two unassembled segments, not finished full songs.
- `samples` uses one source audio interval: `samples_start` defaults to 0 and must be nonnegative; required `samples_end` must be greater than the start and within the source duration. Both support fractional seconds. This is not Inspo.
- `inspo` needs 1–4 publicly accessible authorized HTTP(S) `audio_urls`. Set `instrumental=true` for music without lyrics; `lyric_prompt` generates lyrics only with `custom=true` and no `lyric`. A `persona_id` is channel-dependent, not a guaranteed voice match.
- `all_stems` waits for every stem before terminal success. A playable early URL is not completion of the full stem set.
- `add_stem` and `extract_stem` require `stem_type` from the current API/tool schema. `sounds` needs `sound` and `sound_type` (`one-shot` or `loop`), with optional integer `bpm` (1–300) and `key`. `adjust_speed` needs source `audio_id`, `title` and `speed_multiplier` (0.25–4); `keep_pitch` defaults to false.

MCP exposes these as `suno_add_stem`, `suno_extract_stem`, `suno_generate_sound`, and `suno_adjust_speed`. Inspect the connected schemas before calling; retain and poll the original task ID rather than resubmitting to check progress.

### Replace a song section

This procedure is for `/suno/audios`, not Studio Projects, whose fields differ.

1. Audition the source song and consult `/suno/timing` to select complete musical phrases; do not choose by a fixed lyric-array index. Use the completed song's audio ID, not its task ID. Check the current source duration and select a valid interval in seconds, including fractional seconds when needed.
2. Put only the interval's local new lyrics in `lyric`, preferably matching `prompt`. Here `prompt` means replacement lyrics, not inspiration or style; use optional `style` and `negative_tags` for that direction. A lyric-only request remains supported, but adding `prompt` does not guarantee word-for-word singing. Full-song lyrics can generate an overlong replacement; match the selected phrase's line count, syllables and rhythm where possible.
3. Submit once with `replace_section_result_mode: "full_song"` (the default). The request below assumes the source's 30–50 second interval matches the new phrase; replace the audio ID, interval and words with the user's authorized edit.

```json
POST /suno/audios
{
  "action": "replace_section",
  "audio_id": "YOUR_COMPLETED_AUDIO_ID",
  "model": "chirp-v6",
  "custom": false,
  "instrumental": false,
  "lyric": "New words for this selected phrase",
  "prompt": "New words for this selected phrase",
  "replace_section_start": 30.0,
  "replace_section_end": 50.0,
  "replace_section_result_mode": "full_song",
  "async": true
}
```

4. Retain `task_id` and poll `POST /suno/tasks` with `{"action":"retrieve","id":"YOUR_TASK_ID"}` until terminal success using the audio clip-state rule below. Read the two assembled songs' `id`, `audio_url` and actual `duration` from `response.data`. No further `concat` is needed for `full_song`. If explicitly choosing `candidates` instead, audition and select one unassembled candidate, use its audio `id` for `concat`, then poll that task to obtain a complete song.
5. Audition both results for the new words, natural transitions and reasonable total duration. `full_song` does not guarantee equal length; a longer replacement shifts the later audio. `duration` applies only to ordinary generation and cannot lock this interval. Returned `lyric` is metadata, not an audio transcript: assembled full lyrics depend on source timing being available and may be empty. New text in metadata or task success alone does not prove the lyric change was sung.
6. For another edit, use the selected complete result's `id` as the new `audio_id`; recheck its timing and duration, not the original timestamps. Do not feed the prior full-song `lyric` back as local replacement input. If words remain unchanged, are missing or the song becomes too long, check the source ID, interval, local lyrics and other result first. Polling more cannot alter finished content; preserve task/source IDs, request fields, interval and result audio for support, and obtain authorization before another paid edit.

## Auxiliary operation billing

Check the current price and obtain authorization before submitting. Standard successful-request fees are:

| Operation | Credits per request | Billing unit |
|-----------|---------------------|--------------|
| `POST /suno/lyrics` | 0.08 | One request, even with multiple lyric candidates |
| `POST /suno/voices` | 0.15 | One voice creation request |
| `POST /suno/audios`, `action=stems` | 0.56 | One request for the vocal/accompaniment pair, not per output |

Failed requests are not charged; applicable discounts follow the actual bill. Do not apply these rates to `all_stems`, `extract_stem`, other audio actions, or `/suno/persona` creation.

## Custom Music Models (Beta)

Custom models learn reusable musical characteristics from 6–24 authorized audio files. Creation is a paid, long-running operation. Ask the user to confirm the files and cost before submitting it.

### Create

```json
POST /suno/custom-models
{
  "action": "create",
  "name": "My Album Sound",
  "audio_urls": [
    "https://cdn.example.com/track-01.mp3",
    "https://cdn.example.com/track-02.mp3",
    "https://cdn.example.com/track-03.mp3",
    "https://cdn.example.com/track-04.mp3",
    "https://cdn.example.com/track-05.mp3",
    "https://cdn.example.com/track-06.mp3"
  ]
}
```

Send a stable `Idempotency-Key` header and reuse it after network failures. Save the returned `id`; query it until `status` is `ready`.

### Query and list

```json
POST /suno/custom-models
{"action": "retrieve", "id": "<custom-model-id>"}
```

```json
POST /suno/custom-models
{"action": "retrieve_batch", "status": "ready", "limit": 20, "offset": 0}
```

### Generate

```json
POST /suno/custom-models
{
  "action": "generate",
  "id": "<ready-custom-model-id>",
  "lyric": "[Verse]\nOriginal lyrics here",
  "style": "warm indie pop",
  "title": "New Song",
  "async": true
}
```

Async acceptance is not terminal success: poll the returned task and inspect `response.success`. A custom-model request never falls back to another model. The model must belong to the current Suno application and have `status: "ready"`.

In MCP, `suno_generate_with_custom_model` also accepts `instrumental=true` without lyrics, or `lyric_prompt` for automatic lyrics; otherwise provide `lyric`. Title and style are optional. Inspect its schema for `negative_tags`, `vocal_gender`, `weirdness`, `style_influence`, `duration`, and `callback_url`; preserve explicit `0` control values. Studio uses `suno_manage_project` with `request.action`; follow the version, complete-state and terminal-result rules below.

### Archive

```json
POST /suno/custom-models
{"action": "delete", "id": "<custom-model-id>"}
```

`delete` archives the platform resource and prevents further use. `capacity_released: false` means it does not promise that model capacity was released.

## Studio Projects (Beta)

Use `POST /suno/projects` for versioned multitrack editing, not `/suno/audios`. Only process audio the user has rights to use. Each write is a separate operation. If a write times out or its outcome is unclear, query the original task or retrieve the project before considering any new request.

### Create, retrieve, and save

```json
POST /suno/projects
{"action":"create","title":"My Studio Project"}
```

Save `data.id`, then `retrieve` with that project `id` before editing. The returned `state` is authoritative; modify it rather than inventing track/clip structures. An empty project starts with `{"tracks":[],"timing":{"bps":2}}`.

```json
POST /suno/projects
{"action":"retrieve","id":"PROJECT_ID"}
```

```json
POST /suno/projects
{"action":"save","id":"PROJECT_ID","state":{"tracks":[],"timing":{"bps":2}}}
```

`save` replaces the complete state, not a patch: preserve unknown fields from `retrieve.data.state`. It completes synchronously even if its result includes `task_id`. Only the first save of a new, unversioned project may omit `version_id`. Afterwards, include the latest `version_id` in every modification, candidate generation, and render. After `save`, `add_track`, `commit_candidate`, or `remove_track`, retain the new version from the result. `upload`, `render`, `generate_track`, and `replace_section` do not change the project version. On a project version conflict or stale candidate (HTTP 409), retrieve the current project and replan the edit; do not replay stale edits or candidates.

`timing.bps` is beats per second, must be positive, and defaults to 2 (120 BPM). Clip `startBeats`, `endBeats`, and `readStartBeats` are project beats, not audio-analysis bar positions. Request placement fields `start_beats` / `end_beats` are nonnegative project beats; `start_seconds` / `end_seconds` select source-audio seconds.

### Upload and add audio

```json
POST /suno/projects
{"action":"upload","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","audio_url":"https://cdn.example.com/reference.mp3","async":true}
```

Poll the upload task to success, then read `response.data.candidate.audio_id` and use it in `add_track`:

```json
POST /suno/projects
{"action":"add_track","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","audio_id":"AUDIO_ID","name":"Backing Vocals"}
```

Default placement preserves playback speed and converts audio duration to beats using `timing.bps`.

### Generate, choose, and commit candidates

Projects also accept `chirp-v6.1` and `chirp-v6.1-wild`. For V6 projects, prefer `chirp-v6` for general creation, `chirp-v6-wild` for exploration, or `chirp-v6-mini` for fast iteration. Deprecated public compatibility aliases remain accepted: `chirp-v5-5`, `chirp-v5`, `chirp-v4-5-plus`, `chirp-v4-5`, `chirp-v4`, `chirp-v3-5`, `chirp-v3-0`. An unsupported name returns 400 before submission; an accepted name does not guarantee the selected operation succeeds. Never silently switch models.

```json
POST /suno/projects
{"action":"replace_section","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","source_audio_id":"AUDIO_ID","start_seconds":35.12,"end_seconds":48.76,"model":"chirp-v6","replacement_lyrics":"New section lyrics","async":true}
```

`replace_section` returns two candidates without selecting one. The end must not exceed the actual source duration. `prompt` supplies source lyrics/context; `replacement_lyrics` supplies the new interval lyrics. If `fixed=true`, the range must be shorter than 26 seconds; support is model-dependent and this mode is not verified by the documented Backend run.

For a new track, first add the source audio to the project, then retrieve the complete state and append an empty audio track with a fresh unique `id`, `type:"audio"`, `clips:[]`, `takeLanes:[]`, `mute:false`, `solo:false`, `amplitude:1`, `instrument:{"type":"song"}`, and `color:"#7251F7"`. Save the complete state before generating, retaining its new version and the destination track ID. Render that version to success and use `response.data.audio_id` as the mix reference:

```json
POST /suno/projects
{"action":"generate_track","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","source_audio_id":"AUDIO_ID","render_audio_id":"RENDER_AUDIO_ID","model":"chirp-v6","start_seconds":12,"end_seconds":20,"stem_control_tags":"add Piano","tags":"gentle piano, instrumental","instrumental":true,"vocal_gender":"unspecified","async":true}
```

`generate_track` always submits two candidates; do not send `batch_size`. `stem_control_tags` is descriptive text, not an enum. `instrumental` defaults to true; use `prompt` for new-track text/lyrics and `vocal_gender` (`f`, `m`, `unspecified`, default `unspecified`) for a preference, not a guaranteed result. Both generation actions accept `tags` and `negative_tags` (default empty strings). Source-second ranges are not output-duration guarantees; inspect each candidate's actual duration. Generation does not add candidates to the project.

Poll to success, read `response.data.operation_id` and the chosen `response.data.candidates[].id` (do not substitute project IDs or the commit task ID), and let the user choose a candidate before committing:

```json
POST /suno/projects
{"action":"commit_candidate","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","operation_id":"OPERATION_ID","candidate_id":"CANDIDATE_ID","track_id":"TRACK_ID","async":true}
```

- Candidates are bound to the version used to generate them. Save an empty destination track **before** generating a new-track candidate; creating it afterwards makes the candidate stale.
- Replacement candidates must go back to the original track containing the unique source clip. A full take preserves its placement; an interval replacement preserves the surrounding clips. Do not supply `start_beats` / `end_beats` for these replacements. If duration cannot be matched reliably, the request returns 400 and leaves the project unchanged.
- New-track candidates use the saved empty track and default to the source clip's start, or an explicit non-overlapping range. Overlap on the destination track returns 400.
- To remove a track, confirm the intended track, then submit the current version and retrieve again to verify the remaining state:

```json
POST /suno/projects
{"action":"remove_track","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","track_id":"TRACK_ID"}
```

### Render and recover

```json
POST /suno/projects
{"action":"render","id":"PROJECT_ID","version_id":"CURRENT_VERSION_ID","title":"Final Mix","async":true}
```

Omit `start_beats` / `end_beats` to render from the earliest audible clip start to the latest audible end. Muted tracks/clips are excluded; when solo tracks exist, only those tracks participate. An empty or inaudible project, negative bounds, or an end not greater than the start returns 400. On terminal success, persist the returned `render_id`, `audio_id`, `audio_url`, and duration.

`upload`, `add_track`, `generate_track`, `replace_section`, `commit_candidate`, and `render` always run asynchronously, even with `async:false`. For every asynchronous Projects operation, poll `POST /suno/tasks` with `{"action":"retrieve","id":"TASK_ID"}` every 3–5 seconds. Success requires `finished_at` and `response.success=true`; `response.success=false` indicates failure. Read `response.error` on failure, including after a callback. HTTP 200 or a `task_id` is acceptance, not completed audio. The same task-envelope completion check applies to asynchronous `/suno/audios` requests; inspect the operation-specific result only after the task finishes.

A readable candidate URL or successful commit does not prove the project can render. The documented Backend run generated and committed a new track, but rendering with it failed with `studio_audio_unavailable`; a replacement candidate also failed to commit because its duration matched neither the source nor the selected interval. Keep the original project and candidate for inspection; do not guess placement or automatically repeat paid generation. Before removing an unavailable track, confirm the intended edit with the user, retrieve the current state, remove only that track, then retrieve and render the new version to verify recovery. Projects and candidates are bound to their application and execution environment; do not assume cross-application reuse or automatic failover.

Do not resubmit while the original write is processing or uncertain. If it did not return a task ID, retrieve the project or check task history for evidence of the operation. After confirming failure, submit a new operation only with the user's approval and the current project version where required. Keep `trace_id` for troubleshooting; report `studio_state_invalid` (400), `studio_model_unsupported` (400), `studio_unavailable` / `studio_model_unavailable` (503), `too_many_requests` (429), and `studio_audio_unavailable` / `content_rejected` (403) rather than changing models or discarding edits.

## Auxiliary Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/suno/lyrics` | POST | Generate structured lyrics from a prompt (`model`: `"default"` or `"remi-v1"`) |
| `/suno/style` | POST | Optimize/refine a style description |
| `/suno/mashup-lyrics` | POST | Combine two sets of lyrics |
| `/suno/mp3` | POST | Export a downloadable MP3 URL |
| `/suno/mp4` | POST | Get MP4 video version of a song |
| `/suno/wav` | POST | Convert to lossless WAV format |
| `/suno/midi` | POST | Extract MIDI from a completed `all_stems` output |
| `/suno/vox` | POST | Select a short vocal reference for a VOX persona, not general stem separation |
| `/suno/voices` | POST | Create a reusable voice from an audio URL; requires `audio_url`, with optional `name` and `description` |
| `/suno/timing` | POST | Get word-level timing/subtitles |
| `/suno/availability` | POST | Synchronous song or voice availability precheck (Beta); only a verified offline private clone can return `false` |
| `/suno/persona` | POST | Save a vocal style as a reusable persona; requires `audio_id` and `name` |
| `/suno/persona` | GET | List reusable personas |
| `/suno/persona` | DELETE | Delete a reusable persona |
| `/suno/upload` | POST | Upload external audio for extend/cover |
| `/suno/tasks` | POST | Query task status and results |
| `/suno/custom-models` | POST | Create, generate with, query, list, or archive custom music models |
| `/suno/projects` | POST | Create, retrieve, edit, generate candidates, and render versioned Studio projects (Beta) |

### Export and timing procedures

For `/suno/mp3` or `/suno/wav`, send the completed song's `audio_id`. Each export has its own task ID: poll that export task, not the original generation task. Synchronous/callback results use `data[0].file_url`; task queries use `response.data[0].file_url`. `/suno/mp4` uses `data.video_url` (or `response.data.video_url` in a completed task). Preserve processing failures instead of constructing a download URL.

For MIDI, first submit `/suno/audios` with `action:"all_stems"` and the completed song's `audio_id`. Wait for every stem to finish, choose the desired stem's `data[].id` (under `response.data` in a task query), then pass that stem ID as `audio_id` to `/suno/midi`. Its result contains `instruments[]`, each with `program`, `is_drum` and `notes[]` including pitch, start, end and velocity. MIDI's `state:"complete"` is specific to MIDI, not a generated song's state.

Use `/suno/timing` with the actual audio ID to inspect `data.aligned_words` (word, start, end, confidence) and `data.aligned_lyrics` (sections, lines and words). Combine timings with auditioning before choosing an edit interval; metadata alone is not proof of sung words.

### Create a VOX persona

Use authorized source audio. Submit `/suno/vox` with `audio_id`, `vocal_start` and `vocal_end` in source seconds: `0 ≤ vocal_start < vocal_end`, with a segment shorter than 30 seconds. On success, use `data.id` as `vox_audio_id`; for async results read `response.data` after task completion. `data.vocal_audio_url` is temporary and `wave_response` contains waveform data, not a permanent export.

Then submit `/suno/persona` with the original `audio_id`, a `name`, that `vox_audio_id` and the same `vocal_start`/`vocal_end`. Save the returned `data.persona_id` and use it in `/suno/audios` with `action:"artist_consistency_vox"` and `model:"chirp-v6"`. Do not substitute the VOX ID for the source song ID or confuse this workflow with `stems`/`all_stems`.

## Persona management

Use the same AceDataCloud service Bearer token and include `/suno/persona` in **Allowed APIs** for restricted keys. `GET /suno/persona` listing and `DELETE /suno/persona` deletion cost 0 Credits; no extra billing-exemption header is required. `POST /suno/persona` creation still follows the endpoint's current pricing rules; do not assume all persona operations are free.

List with the actual authorized user's `user_id`; optional `limit` defaults to 50 and `offset` to 0:

```bash
curl --get https://api.acedata.cloud/suno/persona \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  --data-urlencode "user_id=USER_ID" --data-urlencode "limit=50" --data-urlencode "offset=0"
```

Read the returned `items` and `count`, and reuse actual `persona_id` values rather than inventing IDs. Before deleting, confirm the intended persona with the user; free billing is not authorization for deletion. Send the required `persona_id` as a query parameter; `user_id` is optional for ownership verification:

```bash
curl --request DELETE --get https://api.acedata.cloud/suno/persona \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  --data-urlencode "persona_id=PERSONA_ID"
```

Check the returned `success` before reporting deletion.

## Advanced Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `lyric_prompt` | object | Structured prompt payload for auto-generating lyrics (used when `custom: true` without explicit `lyric`) |
| `negative_tags` | string | Style or genre tags to avoid (e.g., `"heavy metal, distortion"`); use for generation with `custom: true` or `replace_section`. No fixed character limit is currently enforced by this endpoint; keep it concise because overly long input may still fail |
| `style_influence` | number | Style adherence from 0–1 in custom mode; preserve explicit `0`. Effect depends on action, mode and model |
| `audio_weight` | number | Audio/reference influence from 0–1; preserve explicit `0`. Model/action dependent, including generation, extension, covers, adding a stem and voice consistency |
| `variety` | string | `off`, `normal`, `high`, `extra`, `max`; only `generate` and `add_stem` |
| `max_mode` | boolean | Enhanced mode for `generate` with `custom=true`, or `add_stem`; costs more, so enable only after explicit user selection and a current price check |
| `duration` | integer | Target track length of 10–360 seconds; only `generate` uses it. Actual length depends on model/mode and must be read from the result |

## Lyrics Format

Use section markers in square brackets:

```
[Verse 1]
Your verse lyrics here

[Chorus]
Catchy chorus lyrics

[Bridge]
Bridge section

[Outro]
Ending lyrics
```

## Audio processing failure recovery

A downloadable audio file does not guarantee its `audio_id` remains usable for follow-up processing such as covers, extension or stem separation. Keep the original audio and task evidence; do not infer processing availability from the download URL.

For `/suno/audios`, preserve these public HTTP 500 error codes instead of reporting a generic failure:

| Code | Meaning |
|------|---------|
| `suno_processing_unavailable` | Music processing is unavailable |
| `suno_model_unavailable` | The selected model is unavailable for this operation |
| `suno_processing_failed` | Music processing returned no audio |

Also preserve HTTP 500 `api_error` with the message `the account may have been offline` when returned by `/suno/audios`.

On any of these errors, retain `task_id` and `trace_id` when returned and contact support with those IDs, never the API key. If submission is uncertain, query the existing task before considering another request. Do not automatically retry a paid operation or silently switch models; a failed result is not authorization for a new billable request.

The optional boolean `error.retryable` describes the original public operation. Only `true` permits considering a later same-parameter retry with bounded backoff after confirming failure and obtaining authorization for any new charge. `false` means do not retry unchanged; if absent, never infer retryability from HTTP 500, `busy`, or error text. Missing inputs, invalid media, moderation and expired resources need correction first. For accepted tasks, timeouts, disconnects, polling or media-delivery failures, query the original `task_id` before considering another submission. A successful retry is billed normally.

Return the actual `image_url` as the original song cover and optional `image_large_url` as its high-resolution cover when present. Do not construct either URL or mistake cover availability for completed audio.

## Gotchas

- `/suno/audios` supports synchronous results and asynchronous submission (`async:true` or `callback_url`). For async tasks, poll `/suno/tasks` using `{"id":"<task_id>"}` or `{"ids":[...],"action":"retrieve_batch"}`; preserve the original task ID after disconnects or uncertainty
- **CRITICAL for `/suno/audios`:** The audio clip-state rule is `state:"succeeded"` for successful generated audio. Task queries require nonempty `finished_at` and `response.success=true`; a finished task with `response.success=false` is failure, even over HTTP 200. NDJSON updates can have `success:true` while audio is `pending`; a preview `audio_url` is not completion
- V6 limits: `lyric` 5000 characters, `title` 100, `style` 1000, inspiration `prompt` 500. For longer lyrics, use the **extend** workflow
- Style tags are descriptive phrases, not enum values (e.g., "Synthwave, Electronic, Dreamy")
- `vocal_gender` ("f"/"m") is a preference, not a guarantee of the actual singing
- For `remaster`, supply the source `audio_id`, omit `model` and select `variation_category` from `subtle`, `normal`, `high` (default `normal`). The result may omit `model`; preserve any failure, including `error.code:"timeout"`, rather than treating missing model metadata as failure or automatically retrying
- Only `generate` uses `duration`; other actions do not. It is a *target*, not a fixed output length; read each returned clip's *actual* `duration` rather than promising the requested length
- The `concat` action merges extended song segments — requires audio_id of the extended track
- `persona` requires an existing `audio_id` and a `name`; optional `vox_audio_id`, `vocal_start`, `vocal_end`, and `description` refine the vocal reference
- Upload external audio via `/suno/upload` before using it with extend/cover

> **MCP:** `pip install mcp-suno` | Hosted: `https://suno.mcp.acedata.cloud/mcp` | See [all MCP servers](https://github.com/AceDataCloud/Skills/blob/main/skills/_shared/mcp-servers.md)
