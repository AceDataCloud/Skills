# Suno by Ace Data Cloud：skills.sh 首次使用

通过 Ace Data Cloud 的 API 在编程助手中使用 Suno。本集成由 **Ace Data Cloud** 维护，不冒充 Suno 原厂官方发布。每个技能可独立安装，不需要先安装通用账户技能或 MCP。

[English](README.md) · [skills.sh 安装入口](https://skills.sh/acedatacloud/skills/suno-music) · [当前模型与价格](https://platform.acedata.cloud/models?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)

生成歌曲时可显式设置 `model` 为 `chirp-v6.1`，或选择 `chirp-v6.1-wild` 探索更多曲风与配器变化。

## 1. 只安装这一个技能

确认仓库为 **acedatacloud/skills**，在项目终端运行：

```bash
npx --yes skills@1.7.2 add acedatacloud/skills --skill suno-music -a codex --yes
npx --yes skills@1.7.2 list
```

`codex` 可换成已支持的 `claude-code` 或 `cursor`。Codex 文件位于 `.agents/skills/suno-music/SKILL.md`；安装后开启新会话。安装不会生成媒体，也不会替你配置 Key。2026-10-18 验过的固定源码是 `v2026.1017.279001`；该版本先于这次说明改进，合并后默认分支才会包含新版说明。

![skills.sh真实安装控件](https://raw.githubusercontent.com/AceDataCloud/Skills/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/installation-page-20261017.jpg)

这是 2026-10-17 拍摄的账户技能真实目录页，用于展示共同安装控件；请使用上面的本服务 slug，不把该图当本服务安装/生成结果。[图片来源和边界](https://github.com/AceDataCloud/Skills/blob/0901d63b7f7d216318463b1c33976838a084da3b/docs/skills-sh/image-sources.json)。

## 2. 注册、登录和复制 Token

打开 [Ace Data Cloud → 我的应用](https://platform.acedata.cloud/console/applications?utm_source=skills_sh&utm_medium=referral&utm_campaign=evergreen)，先注册/登录。进入 **General application（通用应用）**；没有则初始化通用应用。核对 **Suno** 的权限、余额和当前价。使用已保存的 Key。需要新 Key 时，请在通用应用中选择**创建 API Key**。受保护的 Key 只显示一次，请立即保存原始值。掩码无法用于调用。启用 Allowed APIs 时至少放行 `/suno/audios`、`/suno/tasks`，高级动作另查 SKILL.md。

![通用应用 API KEY 复制按钮，标注 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

这是标注复制位置的 Ace 控制台截图，不是 Suno 生成结果。参见[详细密钥指南](https://platform.acedata.cloud/documents/platform-credential-create)和[Suno 当前价格](https://platform.acedata.cloud/services/suno?tab=pricing)。只复制完整 Key，不加 `Bearer `、引号或遮挡字符；不能用 `platform-...` 平台管理 Token 代替服务 API Key。

## 3. Key 放在哪里

skills.sh 不保存凭据。若从终端启动编程助手，先在该终端导出 Key，再启动助手/新会话：

```bash
export ACEDATACLOUD_API_TOKEN="your_api_key_here"
```

已运行的 IDE 要从配置好的环境重启，或按它的官方说明设置私密环境变量；安装技能不代表自动加载 `.env`。不要把 Key 填进聊天、提交 Git 或输出日志。OpenClaw 的 Gateway 设置是另一路，不是本安装路径的前提。

## 4. 首次提交与结果

先读 [SKILL.md](SKILL.md) 的精确请求参数，要求助手用 **Suno by Ace Data Cloud** 和 `chirp-v6` 准备一条请求，核当前费用后才确认向 `/suno/audios` 提交。异步返回时保存 task ID，只向 `/suno/tasks` 查询同一任务，直到成功/失败终态；不要重发生成来查看进度。结果字段按 SKILL.md 读取：Read the audio URL from the completed task result. A preview while pending is not a terminal result.

下面直接复用本技能 Quick Start 的同步参数。**这是收费提交示例，只能在确认服务、当前价格与具体请求后执行；本教程未执行它：**

```bash
curl -X POST https://api.acedata.cloud/suno/audios \
  -H "Authorization: Bearer $ACEDATACLOUD_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"generate","model":"chirp-v6","prompt":"A song for Christmas"}'
```

```json
{
  "success": true,
  "task_id": "c409f30d-4b2f-4ad9-8ae7-f394e367713d",
  "data": [
    {
      "id": "15b56d7a-1ad1-4dc6-bc74-79b102caceeb",
      "title": "Room for One More Chair",
      "audio_url": "https://cdn.acedata2.cloud/suno/15b56d7a-1ad1-4dc6-bc74-79b102caceeb.mp3",
      "model": "chirp-v6",
      "state": "succeeded",
      "duration": 231.96
    },
    {
      "id": "555bf85a-907c-4573-b6f3-e816c04aabb9",
      "title": "Always Room for More",
      "audio_url": "https://cdn.acedata2.cloud/suno/555bf85a-907c-4573-b6f3-e816c04aabb9.mp3",
      "model": "chirp-v6",
      "state": "succeeded",
      "duration": 231.2
    }
  ]
}
```

以上是[公开接入指南](https://platform.acedata.cloud/documents/suno-audios-integration)中对应终态响应的节选，省略其他字段，并非本教程执行结果。新请求会返回自己的 ID 和媒体；使用实际返回的 `data[].audio_url` 试听，保存 `data[].id` 供后续处理。

若主动选择异步提交，按 [SKILL.md](SKILL.md#quick-start) 查询原任务，直到 `finished_at` 非空，再检查 `response.success=true` 并读取 `response.data[].audio_url`；pending 时不重发生成。本教程没有实际生成媒体，还需用原 task/request 对应记录核实唯一账单，不能把安装或示例当真实调用结果。

## 可选：独立凭证

首次调用后，如需独立的接口范围、限额或有效期，再选择 **Manage Keys → Create**；参见[详细密钥指南](https://platform.acedata.cloud/documents/platform-credential-create)。使用现有通用应用 Key 不需要创建新凭证。

## 常见问题

- **401**：检查完整服务 Key、进程是否收到环境变量，Key 值里不要包含 Bearer。
- **403**：查服务权限、过期和 API 限制，也可能是内容审核，先读原错误。
- **400**：核对精确模型和参数，不自行替换模型。
- **429 / 超时 / pending / 5xx**：降并发，先查同一任务或请求历史，不自动重试收费提交。
- **媒体打不开**：确认终态，使用实际返回 URL；支持排障只提供 task/trace ID，不提供 Key。

联系 [dev@acedata.cloud](mailto:dev@acedata.cloud)。站点安装数不代表独立用户或营收；本页三项 UTM 只标识 skills.sh 来源，不证明注册或付费。
