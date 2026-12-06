---
name: qwen-image-ace
description: Generate Qwen images or edit one or more reference images.
---

# Qwen Image in Kimi Code

Use qwen_image_generate for a new image or qwen_image_edit with reference URLs for an edit. Preserve the requested model, dimensions and image count.

Run requests through this plugin’s MCP tools. For a task ID, call `qwen_image_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `qwen_image_list_models`.

The release includes the [shared service guide](../../references/qwen-image/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/qwen-image).
