---
name: suno-ace
description: Use when a Kimi Code user asks to create Suno music from a prompt or lyrics, check Suno models, or retrieve audio for a Suno task ID.
---

# Suno in Kimi Code

Use this plugin's Suno MCP tools. Check models with `suno_list_models` and inspect service actions with `suno_list_actions`. The service action list may include operations outside this plugin.

For a new song, use `suno_generate_music` for a prompt or `suno_generate_custom_music` for supplied lyrics and style. Check the selected tool's input schema. Set `model` to `chirp-v6.1` or `chirp-v6.1-wild` when requested and supported by the connected tool; omitting the model keeps the `chirp-v6` default. Do not silently substitute another model. Generation is billable. Submit the authorized request once and retain its task ID. For an existing ID, call only `suno_get_task`. For pending or processing tasks, give the user the ID so they can resume. Return final audio links on `complete` or the reported error on failure.

The release includes the [shared Suno API guide](../../references/suno-music/SKILL.md) for service terminology and examples. In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/suno-music). Run Kimi requests through the tools above. For credentials and pricing, use the [Kimi setup](../../README.md).
