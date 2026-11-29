# 在 Amp 中使用 Seedream

```sh
amp skill add AceDataCloud/Skills/platforms/amp/skills/seedream-by-acedatacloud
```

也可以从已审核的源码目录运行 `amp skill add ./platforms/amp/skills/seedream-by-acedatacloud`。在[应用管理](https://platform.acedata.cloud/console/applications?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)获取密钥，通过环境变量 `ACEDATACLOUD_API_TOKEN` 提供给 Amp，然后加载此技能。使用 `seedream_list_models` 免费验证工具可访问。

提供生成提示词，或给出源图并描述要编辑的内容或要提取的图层。若响应包含任务 ID，使用 `seedream_get_task` 查询。 执行收费操作前请查看[当前价格](https://platform.acedata.cloud/services/seedream?utm_source=amp&utm_medium=referral&utm_campaign=evergreen)。

[English](README.md) · [使用流程](SKILL.md)
