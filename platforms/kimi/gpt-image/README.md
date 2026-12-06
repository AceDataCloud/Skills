# GPT Image for Kimi Code

GPT Image-only tools with explicit model selection. 通过提示或参考图片生成和编辑图像，并查询原任务。

Open the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json), select **GPT Image**, inspect its permissions, install and run `/reload`. Existing installations keep the ID `gpt-image-by-ace`, commands and MCP permissions.

Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. Obtain your service key in [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and make `uvx` available on the PATH of the Kimi process. The plugin runs `uvx --from mcp-openai-pro==2026.10.19.2 mcp-openai-pro --profile gpt-image` locally.

Start with `/gpt-image-by-ace:check` to inspect models, capabilities or the connection without submitting generation. Run `/gpt-image-by-ace:status <task_id>` to retrieve the original task.

Commands: `/gpt-image-by-ace:check`, `/gpt-image-by-ace:create`, `/gpt-image-by-ace:status`. See the [manifest](kimi.plugin.json) for tool permissions and the [canonical guide](https://github.com/AceDataCloud/Skills/tree/main/skills/gpt-image-2-5) for examples and pricing information.
