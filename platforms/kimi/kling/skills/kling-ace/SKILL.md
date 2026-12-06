---
name: kling-ace
description: Generate Kling videos and work with reference images, motion, storyboards or lip sync.
---

# Kling in Kimi Code

Choose the tool for the requested Kling operation. Use kling_generate_video or kling_generate_video_from_image for basic generation. Use the dedicated motion, storyboard, lip-sync and talking-photo tools when the request and source assets match their schemas.

Run requests through this plugin’s MCP tools. For a task ID, call `kling_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `kling_list_models`.

The release includes the [shared service guide](../../references/kling-video/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/kling-video).
