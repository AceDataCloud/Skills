# Kling for Kimi Code

Generate Kling videos and work with reference images, motion, storyboards or lip sync. 用可灵从文字或图片生成视频，并支持动作控制、分镜和口型同步。

Install **Kling** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/kling-by-ace:check`.
2. For an authorized operation, try `/kling-by-ace:create Animate <image_url> with a slow camera pan.`
3. Use `/kling-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://kling.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/kling-video)
