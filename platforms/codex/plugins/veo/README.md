# Veo for Codex

![Veo product artwork](assets/icon.png)

Create Veo videos from text or authorized reference frames and retrieve the original task.

Install `veo@acedatacloud-codex-services` from the [author catalog](https://github.com/AceDataCloud/Skills/tree/main/platforms/codex). Provide a key for this service through `ACEDATACLOUD_VEO_TOKEN` in the environment that starts Codex. Use your own application key and check service access, the allowed API routes and available balance. Start a new Codex session after installation and ask *List the Veo models.*

List the models with `veo_list_models`. Use `veo_text_to_video` for a text prompt or `veo_image_to_video` for reference frames the user can use. Confirm the chosen model and the user’s permission before creating a video. Keep the returned task ID and use `veo_get_task` to check the same task after reconnecting.

This author candidate bundles its own skill, product artwork, hosted MCP configuration and tool allowlist. [Ace service and pricing](https://platform.acedata.cloud/services/veo?utm_source=codex&utm_medium=referral&utm_campaign=evergreen)
