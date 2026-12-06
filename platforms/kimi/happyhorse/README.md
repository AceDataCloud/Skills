# HappyHorse for Kimi Code

HappyHorse video tools and same-task results. 从文字、图片或参考素材生成视频，并查询原任务。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **HappyHorse**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `happyhorse-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). The remote MCP endpoint is `https://happyhorse.mcp.acedata.cloud/mcp`.

Start with `/happyhorse-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/happyhorse-by-ace:status <task_id>` to retrieve the original task.

Commands: `/happyhorse-by-ace:check`, `/happyhorse-by-ace:create`, `/happyhorse-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/happyhorse-video) for examples and pricing information.
