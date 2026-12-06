# Nano Banana for Kimi Code

Nano Banana image tools and same-task results. 用提示词或参考图生成、编辑图片，并查询原任务。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **Nano Banana**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `nano-banana-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). The remote MCP endpoint is `https://nanobanana.mcp.acedata.cloud/mcp`.

Start with `/nano-banana-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/nano-banana-by-ace:status <task_id>` to retrieve the original task.

Commands: `/nano-banana-by-ace:check`, `/nano-banana-by-ace:create`, `/nano-banana-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/nano-banana-image) for examples and pricing information.
