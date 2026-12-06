# Grok Video for Kimi Code

Generate Grok videos from text or a reference image. 通过文字提示或参考图片生成 Grok 视频。

Install **Grok Video** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/grok-video-by-ace:check`.
2. For an authorized operation, try `/grok-video-by-ace:create Create a five-second video of clouds rolling over a mountain.`
3. Use `/grok-video-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://grok.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/grok-video)
