# Seedream for Codex

![Seedream product artwork](assets/icon.png)

Generate, edit, or decompose Seedream images and retrieve the original task.

Install `seedream@acedatacloud-codex-services` from the [author catalog](https://github.com/AceDataCloud/Skills/tree/main/platforms/codex). Provide a key for this service through `ACEDATACLOUD_SEEDREAM_TOKEN` in the environment that starts Codex. Use your own application key and check service access, the allowed API routes and available balance. Start a new Codex session after installation and ask *List the Seedream models and sizes.*

Use `seedream_list_models` and `seedream_list_sizes` to check the model and compatible size. Choose the requested generation, authorized reference edit, or supported layer decomposition tool. Explicitly confirm paid creation before calling it. Retain the original task ID and use `seedream_get_task` for status and outputs. Preserve layer metadata in decomposition results.

This author candidate bundles its own skill, product artwork, hosted MCP configuration and tool allowlist. [Ace service and pricing](https://platform.acedata.cloud/services/seedream?utm_source=codex&utm_medium=referral&utm_campaign=evergreen)
