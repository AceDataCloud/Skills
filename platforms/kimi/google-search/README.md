# Google Search for Kimi Code

Search Google for web results with source URLs and snippets. 搜索 Google 并返回网页摘要和来源链接。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **Google Search**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `google-search-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and make `uvx` available on the PATH of the Kimi process. The plugin runs `uvx mcp-serp==2026.11.27.1` locally.

Start with `/google-search-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Use the search command for a real web query. Country and language discovery does not submit a search.

Commands: `/google-search-by-ace:check`, `/google-search-by-ace:search`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/google-search) for examples and pricing information.
