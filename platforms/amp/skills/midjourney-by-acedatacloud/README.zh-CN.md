# 在 Amp 中使用 Midjourney

```sh
amp skill add AceDataCloud/Skills/platforms/amp/skills/midjourney-by-acedatacloud
```

也可以从已审核的源码目录运行 `amp skill add ./platforms/amp/skills/midjourney-by-acedatacloud`。在[应用管理](https://platform.acedata.cloud/console/applications?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)获取密钥，通过环境变量 `ACEDATACLOUD_API_TOKEN` 提供给 Amp，然后加载此技能。使用 `midjourney_list_actions` 免费验证工具可访问。

可先用 `midjourney_imagine` 根据场景描述生成图像。后续处理传入相应的图像或视频 ID，状态查询沿用原任务 ID。 执行收费操作前请查看[当前价格](https://platform.acedata.cloud/services/d87e5e99-b797-4ade-9e73-b896896b0461?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)。

[English](README.md) · [使用流程](SKILL.md)
