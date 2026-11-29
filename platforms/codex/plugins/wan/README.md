# Wan for Codex

![Wan product artwork](assets/icon.png)

Create Wan videos with text, frames, or references and retrieve results by original task ID.

Install `wan@acedatacloud-codex-services` from the [author catalog](https://github.com/AceDataCloud/Skills/tree/main/platforms/codex). Provide a key for this service through `ACEDATACLOUD_WAN_TOKEN` in the environment that starts Codex. Use your own application key and check service access, the allowed API routes and available balance. Start a new Codex session after installation and ask *List the Wan models and resolutions.*

Start with `wan_list_models` and `wan_list_resolutions`. Use only the corresponding text, image, or multi-reference video action after confirming the supported inputs and billable request. Keep the original task ID and query it with `wan_get_task`.

This author candidate bundles its own skill, product artwork, hosted MCP configuration and tool allowlist. [Ace service and pricing](https://platform.acedata.cloud/services/wan?utm_source=codex&utm_medium=referral&utm_campaign=evergreen)
