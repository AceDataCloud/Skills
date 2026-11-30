---
name: wan-codex
description: Create Wan videos with text, frames, or references and retrieve results by original task ID.
---

# Wan in Codex

Start with `wan_list_models` and `wan_list_resolutions`. Use only the corresponding text, image, or multi-reference video action after confirming the supported inputs and billable request. Keep the original task ID and query it with `wan_get_task`.

Use the plugin's product-specific MCP tools and the user's own scoped application key in `ACEDATACLOUD_WAN_TOKEN`. Keep the credential in the Codex process environment. Keep each original task ID and inspect history before retrying an uncertain submission. [Ace service and pricing](https://platform.acedata.cloud/services/wan?utm_source=codex&utm_medium=referral&utm_campaign=evergreen) · [API skill](https://github.com/AceDataCloud/Skills/tree/main/skills/wan-video)
