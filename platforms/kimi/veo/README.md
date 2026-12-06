# Veo for Kimi Code

Create Veo videos from text or frames and retrieve the original task. 用文字或图片生成 Veo 视频，并查询原任务。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **Veo**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `veo-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and make `uvx` available on the PATH of the Kimi process. The plugin runs `uvx mcp-veo==2026.11.27.0` locally.

Start with `/veo-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/veo-by-ace:status <task_id>` to retrieve the original task.

Commands: `/veo-by-ace:check`, `/veo-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/veo-video) for examples and pricing information.
