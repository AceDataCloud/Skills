---
name: flux-ace
description: Generate and edit Flux images, or create FLUX videos.
---

# Flux in Kimi Code

Use flux_generate_image for a text prompt, flux_edit_image for a reference image plus editing instructions, or flux_generate_video for a video. Check the tool schema for the requested dimensions and input images.

Run requests through this plugin’s MCP tools. For a task ID, call `flux_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `flux_list_models`.

The release includes the [shared service guide](../../references/flux-image/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/flux-image).
