# Wan for Kimi Code

Generate Wan videos with text, frames, or references and retrieve the original task. 用提示词、关键帧或参考素材生成视频，并查询原任务。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **Wan**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `wan-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and make `uvx` available on the PATH of the Kimi process. The plugin runs `uvx mcp-wan==2026.11.28.0` locally.

Start with `/wan-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/wan-by-ace:status <task_id>` to retrieve the original task.

Commands: `/wan-by-ace:check`, `/wan-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/wan-video) for examples and pricing information.
