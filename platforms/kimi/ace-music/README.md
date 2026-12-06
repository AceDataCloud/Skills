# ACE Music for Kimi Code

ACE Music tools and original-task results. 用文字或歌词创作音乐，翻唱或混合授权音轨。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **ACE Music**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `ace-music-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). The remote MCP endpoint is `https://acemusic.mcp.acedata.cloud/mcp`.

Start with `/ace-music-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/ace-music-by-ace:status <task_id>` to retrieve the original task.

Commands: `/ace-music-by-ace:check`, `/ace-music-by-ace:create`, `/ace-music-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/ace-music) for examples and pricing information.
