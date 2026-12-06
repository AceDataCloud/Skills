# MiniMax for Kimi Code

Generate MiniMax videos from prompts, images or audio references. 使用 MiniMax 从文字、图片或音频参考生成视频。

Install **MiniMax** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/minimax-by-ace:check`.
2. For an authorized operation, try `/minimax-by-ace:create Make a video of a paper boat drifting across a pond.`
3. Use `/minimax-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://minimax.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/minimax-video)
