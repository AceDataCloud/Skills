# Wan

![Wan service icon](assets/service-icon.png)

[简体中文](readme/README_zh_Hans.md) · Version 0.1.0

Create Wan videos from a prompt or reference image, inspect model options, and retrieve results by their original task ID. This independent Claude Code plugin is maintained by Ace Data Cloud.

## Install

Use Claude Code 2.1.328 or later and install [uv](https://docs.astral.sh/uv/) so Claude Code can run the exact MCP package through `uvx`.

```text
/plugin marketplace add AceDataCloud/Skills
/plugin install wan@acedatacloud-skills
```

Open [Applications](https://platform.acedata.cloud/console/applications?utm_source=github&utm_medium=referral&utm_campaign=evergreen), [locate the application](assets/get-api-key-en.png), and [create a dedicated key](assets/create-api-key-en.png) for Wan. Enter its raw token in the plugin's masked **Ace Data Cloud API Token** setting. Claude Code supplies the token to the launched Wan process.

## First use

Ask for supported models, actions, or resolutions to consult the built-in reference in the [pinned MCP package](https://pypi.org/project/mcp-wan/2026.11.28.0/). For a requested generation, choose a model and supported reference input. The MCP sends the parameters and supplied media URLs to the Ace Data Cloud Wan API. Generation uses credits. Check [current pricing](https://platform.acedata.cloud/models?utm_source=github&utm_medium=referral&utm_campaign=evergreen) before submission and use `wan_get_task` with the original task ID to retrieve the result.

[Support](https://platform.acedata.cloud/support?utm_source=github&utm_medium=referral&utm_campaign=evergreen)
