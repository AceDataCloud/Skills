# Seedance for Kimi Code

Seedance video tools and same-task results. 从文字或图片生成视频，并取回原任务成片。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **Seedance**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `seedance-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). The remote MCP endpoint is `https://seedance.mcp.acedata.cloud/mcp`.

Start with `/seedance-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/seedance-by-ace:status <task_id>` to retrieve the original task.

Commands: `/seedance-by-ace:check`, `/seedance-by-ace:create`, `/seedance-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/seedance-video) for examples and pricing information.
