# Suno for Kimi Code

Create songs and instrumentals from a prompt or your own lyrics, then retrieve finished audio using the task ID. Ace Data Cloud maintains this independent integration and bills music generation to your Ace account.

### Install and try it

In Kimi Code, open the publisher catalog, select **Suno**, review the permissions and install. For an existing `suno-by-ace` installation, select its update. Run `/reload` to load the change.

```text
/plugins marketplace https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json
```

1. Sign in to [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). Copy a service API key from your General application or a Suno-authorized application. Restricted keys need `/suno/audios` for generation and `/suno/tasks` for lookup.
2. Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi and restart it. On macOS or Linux, run `read -rs ACEDATACLOUD_API_TOKEN`, enter the key, then run `export ACEDATACLOUD_API_TOKEN` and `kimi`. On PowerShell 7.1+, use `$env:ACEDATACLOUD_API_TOKEN = Read-Host -MaskInput` and then `kimi`.
3. Run `/suno-by-ace:check` to list models without generating audio. If the server is disabled, enable **suno** in the plugin details and reload.
4. Review [current Suno pricing](https://platform.acedata.cloud/services/suno?tab=pricing&utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen). Try `/suno-by-ace:create A quiet instrumental piano melody for sunrise`. To resume, use `/suno-by-ace:status <task_id>`. Keep the original task ID until the song finishes.

**中文快速开始**　在 Kimi Code 中运行上面的目录命令，选 **Suno** 安装。将服务 API Key 配置到启动 Kimi 的进程环境变量 `ACEDATACLOUD_API_TOKEN`，重启后运行 `/suno-by-ace:check` 查看模型。用 `/suno-by-ace:create 写一首雨夜的钢琴曲，纯音乐` 创作，用 `/suno-by-ace:status <任务 ID>` 取回音频。创作前请确认价格，查询进度请使用原任务 ID。

### What Kimi connects to

One hosted HTTP MCP server at `https://suno.mcp.acedata.cloud/mcp` receives the service token, submitted prompts or lyrics, and task IDs as needed. The plugin allows five tools: `suno_list_models`, `suno_list_actions`, `suno_generate_music`, `suno_generate_custom_music`, and `suno_get_task`. It registers one Skill and three slash commands. For a setup error, inspect `/plugins info suno-by-ace` and `/mcp`. Check key expiration and scope for authentication errors. On a timeout, keep the original task ID.

[Hosted MCP source](https://github.com/AceDataCloud/SunoMCP) · [Shared Suno Skill and illustrated setup](https://github.com/AceDataCloud/Skills/tree/main/skills/suno-music) · [Support](https://github.com/AceDataCloud/Skills/issues) · [Kimi plugin documentation](https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/customization/plugins.md) · [Kimi Code partner review request](https://github.com/MoonshotAI/kimi-code/issues/4266)

The plugin adapter retains its [MIT license](LICENSE). The bundled shared guides are licensed under Apache-2.0.
