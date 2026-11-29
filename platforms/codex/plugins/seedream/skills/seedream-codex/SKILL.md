---
name: seedream-codex
description: Generate, edit, or decompose Seedream images and retrieve the original task.
---

# Seedream in Codex

Use `seedream_list_models` and `seedream_list_sizes` to check the model and compatible size. Choose the requested generation, authorized reference edit, or supported layer decomposition tool. Explicitly confirm paid creation before calling it. Retain the original task ID and use `seedream_get_task` for status and outputs. Preserve layer metadata in decomposition results.

Use the plugin's product-specific MCP tools and the user's own scoped application key in `ACEDATACLOUD_SEEDREAM_TOKEN`. Keep the credential in the Codex process environment. Keep each original task ID and inspect history before retrying an uncertain submission. [Ace service and pricing](https://platform.acedata.cloud/services/seedream?utm_source=codex&utm_medium=referral&utm_campaign=evergreen) · [API skill](https://github.com/AceDataCloud/Skills/tree/main/skills/seedream-image)
