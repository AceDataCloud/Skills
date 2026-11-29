---
name: veo-codex
description: Create Veo videos from text or authorized reference frames and retrieve the original task.
---

# Veo in Codex

List the models with `veo_list_models`. Use `veo_text_to_video` for a text prompt or `veo_image_to_video` for reference frames the user can use. Confirm the chosen model and the user’s permission before creating a video. Keep the returned task ID and use `veo_get_task` to check the same task after reconnecting.

Use the plugin's product-specific MCP tools and the user's own scoped application key in `ACEDATACLOUD_VEO_TOKEN`. Keep the credential in the Codex process environment. Keep each original task ID and inspect history before retrying an uncertain submission. [Ace service and pricing](https://platform.acedata.cloud/services/veo?utm_source=codex&utm_medium=referral&utm_campaign=evergreen) · [API skill](https://github.com/AceDataCloud/Skills/tree/main/skills/veo-video)
