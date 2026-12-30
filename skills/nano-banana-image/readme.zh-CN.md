# Nano Banana by Ace Data Cloud：skills.sh 首次使用

通过 Ace Data Cloud 的 API 在编程助手中使用 Nano Banana。本集成由 **Ace Data Cloud** 维护，不冒充 Nano Banana 原厂官方发布。每个技能可独立安装，不需要先安装通用账户技能或 MCP。

[English](README.md) · [skills.sh 安装入口](https://skills.sh/acedatacloud/skills/nano-banana-image) · [当前模型与价格](https://platform.acedata.cloud/models?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)

## 1. 只安装这一个技能

确认仓库为 **acedatacloud/skills**，在项目终端运行：

```bash
npx --yes skills@1.7.2 add acedatacloud/skills --skill nano-banana-image -a codex --yes
npx --yes skills@1.7.2 list
```

`codex` 可换成已支持的 `claude-code` 或 `cursor`。Codex 文件位于 `.agents/skills/nano-banana-image/SKILL.md`；安装后开启新会话。安装不会生成媒体，也不会替你配置 Key。2026-10-18 验过的固定源码是 `v2026.1017.279001`；该版本先于这次说明改进，合并后默认分支才会包含新版说明。

![skills.sh真实安装控件](https://raw.githubusercontent.com/AceDataCloud/Skills/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/installation-page-20261017.jpg)

这是 2026-10-17 拍摄的账户技能真实目录页，用于展示共同安装控件；请使用上面的本服务 slug，不把该图当本服务安装/生成结果。[图片来源和边界](https://github.com/AceDataCloud/Skills/blob/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/image-sources.json)。

## 2. 注册、登录和复制 Token

1. 打开 [Ace Data Cloud → 我的应用](https://platform.acedata.cloud/console/applications?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)，先注册/登录。
2. 进入 **General application（通用应用）**；没有则初始化通用应用。核对 **Nano Banana** 的权限、余额和当前价。
3. 使用已保存的 Key。需要新 Key 时，请在通用应用中选择**创建 API Key**。受保护的 Key 只显示一次，请立即保存原始值。掩码无法用于调用。启用 Allowed APIs 时至少放行 `/nano-banana/images`、`/nano-banana/tasks`。

![通用应用 API KEY 复制按钮，标注 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

只复制完整 Key 值，不加 `Bearer `、引号或遮挡字符；不能用 `platform-...` 平台管理 Token 代替服务 API Key。[详细密钥指南（简体中文）](https://platform.acedata.cloud/documents/platform-credential-create?lang=zh-CN) · [当前 Nano Banana 价格](https://platform.acedata.cloud/services/nano-banana?tab=pricing)

## 3. Key 放在哪里

skills.sh 不保存凭据。若从终端启动编程助手，先在该终端导出 Key，再启动助手/新会话：

```bash
export ACEDATACLOUD_API_TOKEN="your_api_key_here"
```

已运行的 IDE 要从配置好的环境重启，或按它的官方说明设置私密环境变量；安装技能不代表自动加载 `.env`。不要把 Key 填进聊天、提交 Git 或输出日志。OpenClaw 的 Gateway 设置是另一路，不是本安装路径的前提。

## 4. 首次提交与结果

先读 [SKILL.md](SKILL.md)，核对[当前 Nano Banana 价格](https://platform.acedata.cloud/services/nano-banana?tab=pricing)，确认一张图片的收费提交。下面的同步 Pro 请求与匹配响应节选来自 Backend [对接指南（简体中文）](https://platform.acedata.cloud/documents/nano-banana-images-integration?lang=zh-CN)；本教程没有执行生成。源文档没有 Nano Banana 3 响应示例，因此不把 Pro 结果改称为 3 的结果。

```bash
curl -X POST https://api.acedata.cloud/nano-banana/images \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"generate","model":"nano-banana-pro","prompt":"A photorealistic close-up portrait of an elderly Japanese ceramicist with deep, sun-etched wrinkles and a warm, knowing smile. He is carefully inspecting a freshly glazed tea bowl. The setting is his rustic, sun-drenched workshop. The scene is illuminated by soft, golden hour light streaming through a window, highlighting the fine texture of the clay. Captured with an 85mm portrait lens, resulting in a soft, blurred background (bokeh). The overall mood is serene and masterful. Vertical portrait orientation.","count":1}'
```

```json
{
  "success": true,
  "task_id": "70e6931b-6e34-43db-9e36-8765e2809d04",
  "trace_id": "60df8d38-f265-4986-aec7-75c9220bced2",
  "data": [
    {
      "image_url": "https://cdn.acedata.cloud/assets/examples/nanobanana/1d0160b4-93f9-4229-8926-ea9ef0bed336-34b3dc2195e8.png"
    }
  ]
}
```

打开自己实际返回的 `data[].image_url`；节选省略了回显的 `prompt`。新请求会返回自己的 ID 和图片。保留 `task_id`、`trace_id`。异步或连接中断时，按 [同一任务完成流程](SKILL.md#retrieve-the-same-task-to-completion) 查询 `/nano-banana/tasks`：`finished_at` 缺失/为空表示 pending，即使已有预览 URL；只有非空 `finished_at` 且 `response.success=true` 才能读取 `response.data[].image_url`。不要重发生成来查看进度。用原请求的用量记录核实最终账单。

## 进阶：Nano Banana 3

在 `/nano-banana/images` 明确设置 `model:"nano-banana-3"`，用于文生图或参考图编辑。两种动作都支持 1K、2K、4K、8K；长画幅包括 `1:4`、`4:1`、`1:8`、`8:1`。比例可用性取决于模型；所有 Nano Banana 模型编辑时省略 `aspect_ratio`，由模型以输入图作为画幅参考；`resolution` 独立控制分辨率档位，不保证最终像素尺寸。显式 `auto` 会识别提示词里的比例、横竖或布局要求并选择受支持预设；未识别时编辑沿用参考图画幅（仅要求清晰度或“2K”也如此），生成则使用默认画幅。显式比例会重构画幅，可能重绘图片。完整请求见 [生成与编辑流程](SKILL.md#3-nano-banana-3-generation-and-editing)。

Nano Banana 3 的 1K/2K 每张成功图片 0.28 Credits，4K 为 0.44 Credits，8K 为 0.71 Credits。`count` 支持 1–4，默认 1；部分成功只按返回图片计费。提交前核对实时价格。没有 `nano-banana-3:official`；原生接口支持不代表 OpenAI 兼容图片接口也支持。两种接口的请求/响应字段不能混用。[公开 API 文档（简体中文）](https://platform.acedata.cloud/documents/nano-banana-images?lang=zh-CN)

透明 PNG 使用 `nano-banana-3` 和 `background:"transparent"`。拆分有权使用的参考图时，设置 `action:"edit"`、提示词、`image_urls`、`layers:true`、`count:1`；省略 `background` 或选 `auto`/`opaque`，不能选 `transparent`。终态成功后，按 `z_index` 升序叠放 `data[].image_url`：0 是不透明底图，之后为同画布的透明前景 PNG。一组成功图层按所选分辨率结算一次，不按返回层数收费。见 [透明背景与栅格图层流程](SKILL.md#4-nano-banana-3-transparent-backgrounds-and-raster-layers)；异步时查询同一任务直至完成。

## Gemini 原生客户端

使用 `generateContent` 时，将 Gemini 模型 ID（例如 `gemini-nano-banana-3`）填入 URL。结果是 `candidates[].content.parts[].inlineData` 中的图片数据，不是图片 URL 或任务 ID。见 [请求示例和型号尺寸](SKILL.md#gemini-native-image-generation-and-editing)及 [Gemini 原生接口指南（简体中文）](https://platform.acedata.cloud/documents/gemini-generate-content-api?lang=zh-CN)。

## 可选：独立凭据

首次跑通后，如需独立范围、有效期或消费限制，再使用 **Manage Keys → Create**；通用应用 Key 无需先创建新凭据。按[详细密钥指南（简体中文）](https://platform.acedata.cloud/documents/platform-credential-create?lang=zh-CN)操作，Allowed APIs 限制中包含 `/nano-banana/images`、`/nano-banana/tasks`。

## 常见问题

- **401**：检查完整服务 Key、进程是否收到环境变量，Key 值里不要包含 Bearer。
- **403**：查服务权限、过期和 API 限制，也可能是内容审核，先读原错误。
- **400**：核对精确模型和参数，不自行替换模型。
- **429 / 超时 / pending / 5xx**：降并发，先查同一任务或请求历史，不自动重试收费提交。
- **媒体打不开**：确认终态，使用实际返回 URL；支持排障只提供 task/trace ID，不提供 Key。

联系 [dev@acedata.cloud](mailto:dev@acedata.cloud)。站点安装数不代表独立用户或营收；本页三项 UTM 只标识 skills.sh 来源，不证明注册或付费。
