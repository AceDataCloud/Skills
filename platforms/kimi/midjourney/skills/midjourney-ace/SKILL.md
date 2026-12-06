---
name: midjourney-ace
description: Imagine, describe, edit and transform Midjourney images or animate them into videos.
---

# Midjourney in Kimi Code

Use midjourney_imagine for text-to-image, midjourney_describe for a reference image, or the edit, blend and video tools for those requests. Keep image IDs for operations on completed images. Use task IDs for status.

Run requests through this plugin’s MCP tools. For a task ID, call `midjourney_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `midjourney_list_actions`.

The release includes the [shared service guide](../../references/midjourney-image/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/midjourney-image).
