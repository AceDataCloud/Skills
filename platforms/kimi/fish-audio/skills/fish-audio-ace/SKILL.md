---
name: fish-audio-ace
description: Synthesize speech from text using a Fish Audio voice and retrieve the audio.
---

# Fish Audio in Kimi Code

Use fish_generate_audio for speech. Preserve the requested voice, language and output format. Use fish_list_models and fish_get_model to look up voices. Use fish_create_model only for an explicit voice-model creation request with authorized references.

Run requests through this plugin’s MCP tools. For a task ID, call `fish_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `fish_get_usage_guide`.

The release includes the [shared service guide](../../references/fish-audio/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/fish-audio).
