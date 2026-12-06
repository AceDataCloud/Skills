# Qwen Image for Kimi Code

Generate Qwen images or edit one or more reference images. 使用通义千问生成图像，或根据提示编辑参考图片。

Install **Qwen Image** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/qwen-image-by-ace:check`.
2. For an authorized operation, try `/qwen-image-by-ace:create Edit <image_url> to change the background to a night sky.`
3. Use `/qwen-image-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://qwen-image.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/qwen-image)
