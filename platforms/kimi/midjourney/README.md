# Midjourney for Kimi Code

Imagine, describe, edit and transform Midjourney images or animate them into videos. 用 Midjourney 绘图、描述或编辑图像，也可将图像生成视频。

Install **Midjourney** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/midjourney-by-ace:check`.
2. For an authorized operation, try `/midjourney-by-ace:create Imagine a watercolor lighthouse at dusk.`
3. Use `/midjourney-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://midjourney.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/midjourney-image)
