# 在 Amp 中使用 Veo

```sh
amp skill add AceDataCloud/Skills/platforms/amp/skills/veo-by-acedatacloud
```

也可以从已审核的源码目录运行 `amp skill add ./platforms/amp/skills/veo-by-acedatacloud`。在[应用管理](https://platform.acedata.cloud/console/applications?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)获取密钥，通过环境变量 `ACEDATACLOUD_API_TOKEN` 提供给 Amp，然后加载此技能。使用 `veo_list_models` 免费验证工具可访问。

描述场景和运动，或提供有权使用的参考图片。保存原任务 ID，使用 `veo_get_task` 查询状态。 执行收费操作前请查看[当前价格](https://platform.acedata.cloud/services/veo?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)。

[English](README.md) · [使用流程](SKILL.md)
