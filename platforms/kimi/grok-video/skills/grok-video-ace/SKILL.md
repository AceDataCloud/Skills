---
name: grok-video-ace
description: Generate Grok videos from text or a reference image.
---

# Grok Video in Kimi Code

Use grok_text_to_video for a prompt or grok_image_to_video for an image URL. Keep model and duration within the connected tool schema. This plugin handles video. Chat uses the existing Kimi model-provider configuration.

Run requests through this plugin’s MCP tools. For a task ID, call `grok_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `grok_list_models`.

The release includes the [shared service guide](../../references/grok-video/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/grok-video).
