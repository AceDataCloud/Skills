# Wan

![Wan 服务图标](../assets/service-icon.png)

[English](../README.md) · 版本 0.1.0

这个独立的 Claude Code 插件由 Ace Data Cloud 维护。它可以使用提示词或参考图生成 Wan 视频、查看模型选项，以及按原任务 ID 查询结果。

## 安装

使用 Claude Code 2.1.328 或更高版本并安装 [uv](https://docs.astral.sh/uv/)，以便 Claude Code 通过 `uvx` 启动指定版本的 MCP。

```text
/plugin marketplace add AceDataCloud/Skills
/plugin install wan@acedatacloud-skills
```

在[应用管理](https://platform.acedata.cloud/console/applications?utm_source=github&utm_medium=referral&utm_campaign=evergreen)中[找到应用](../assets/get-api-key-en.png)，为 Wan [创建独立密钥](../assets/create-api-key-en.png)。把原始密钥填入插件受保护的 **Ace Data Cloud API Token** 选项。Claude Code 会将其传给启动的 Wan 进程。

## 初次使用

先查看[指定版本 MCP](https://pypi.org/project/mcp-wan/2026.11.28.0/)内置的模型、动作和分辨率。发起生成前核对模型与参考输入的支持范围。MCP 会把请求参数和提供的素材 URL 发给 Ace Data Cloud Wan API。生成消耗 Credits。请先核对[当前价格](https://platform.acedata.cloud/models?utm_source=github&utm_medium=referral&utm_campaign=evergreen)，然后用 `wan_get_task` 查询原任务 ID。

[联系支持](https://platform.acedata.cloud/support?utm_source=github&utm_medium=referral&utm_campaign=evergreen)
