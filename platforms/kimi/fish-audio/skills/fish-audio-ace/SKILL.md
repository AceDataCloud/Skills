---
name: fish-audio-ace
description: Synthesize speech from text using a Fish Audio voice and retrieve the audio.
---

# Fish Audio in Kimi Code

Use fish_generate_audio for speech. Preserve the requested voice, language and output format. Use fish_list_models and fish_get_model to look up voices. Use `fish_create_model` only when the user explicitly confirms long-term public publication of an authorized voice recording. For one-time synthesis, supply either `reference_audio_url` plus its verbatim `reference_text`, or `references`; omit `reference_id` and do not create a voice model.

Run requests through this plugin’s MCP tools. For a task ID, call `fish_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `fish_get_usage_guide`.

The release includes the [shared service guide](../../references/fish-audio/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/fish-audio).
