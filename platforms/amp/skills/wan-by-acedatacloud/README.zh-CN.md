# 在 Amp 中使用 Wan

```sh
amp skill add AceDataCloud/Skills/platforms/amp/skills/wan-by-acedatacloud
```

也可以从已审核的源码目录运行 `amp skill add ./platforms/amp/skills/wan-by-acedatacloud`。在[应用管理](https://platform.acedata.cloud/console/applications?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)获取密钥，通过环境变量 `ACEDATACLOUD_API_TOKEN` 提供给 Amp，然后加载此技能。使用 `wan_list_models` 免费验证工具可访问。

描述预期动效、画幅及视频时长。需要时提供参考素材，并保存原任务 ID 供 `wan_get_task` 查询。 执行收费操作前请查看[当前价格](https://platform.acedata.cloud/services/wan?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)。

[English](README.md) · [使用流程](SKILL.md)
