# Flux for Kimi Code

Generate and edit Flux images, or create FLUX videos. 使用 Flux 生成或编辑图像，也可创建 FLUX 视频。

Install **Flux** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/flux-by-ace:check`.
2. For an authorized operation, try `/flux-by-ace:create Generate a square image of a paper boat on a lake.`
3. Use `/flux-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://flux.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/flux-image)
