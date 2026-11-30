# Ace Data Cloud service plugins for Codex

This author catalog contains four separately installable native plugins. Each carries its own product artwork, skill, MCP tool allowlist and environment variable for its application key. Grant each application key only the access needed for the chosen service. [Codex plugin documentation](https://developers.openai.com/codex/plugins) · [Ace Applications](https://platform.acedata.cloud/console/applications?utm_source=codex&utm_medium=referral&utm_campaign=evergreen)

| Product | Native ID | Key environment variable | First use |
| --- | --- | --- | --- |
| [Veo](plugins/veo/README.md) | `veo` | `ACEDATACLOUD_VEO_TOKEN` | List models, then create or recover one video task. |
| [Google Search](plugins/google-search/README.md) | `google-search` | `ACEDATACLOUD_SERP_TOKEN` | List countries and languages, then search the public web when authorized. |
| [Seedream](plugins/seedream/README.md) | `seedream` | `ACEDATACLOUD_SEEDREAM_TOKEN` | List models and sizes, then generate, edit or decompose an image. |
| [Wan](plugins/wan/README.md) | `wan` | `ACEDATACLOUD_WAN_TOKEN` | List models and resolutions, then create and recover a video task. |

From the root of a reviewed checkout, register the author catalog and install the single product you want.

```sh
codex plugin marketplace add ./platforms/codex
codex plugin list
codex plugin add google-search@acedatacloud-codex-services
```

Start a new Codex session with the selected application key in its process environment. Review the product's tool scope before using it. The user must authorize each paid search or generation. Asynchronous tasks keep their original task IDs for subsequent lookup.

The author catalog is distributed as source. Formal submission through OpenAI's publisher portal, reviewer credentials, tool scanning and a verified public install page are separate steps. [Official submission guide](https://developers.openai.com/plugins/deploy/submission)

## 中文安装说明

在已审核的源码检出目录中执行 `codex plugin marketplace add ./platforms/codex`，再用 `codex plugin add <产品 ID>@acedatacloud-codex-services` 只安装需要的一项。在启动 Codex 的进程中配置对应的产品应用 Key，开启新会话后先检查工具及产品范围。收费搜索或生成需由用户确认。异步任务沿原 ID 查询即可。
