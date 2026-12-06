---
name: minimax-ace
description: Generate MiniMax videos from prompts, images or audio references.
---

# MiniMax in Kimi Code

Use the MiniMax video tool whose schema matches the supplied text, images or audio. For structured multimodal input use minimax_generate_video. Keep the requested model and references.

Run requests through this plugin’s MCP tools. For a task ID, call `minimax_get_task` and preserve the original ID until the task finishes. Check setup without creating media using `minimax_list_models`.

The release includes the [shared service guide](../../references/minimax-video/SKILL.md). In a source checkout, use the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/minimax-video).
