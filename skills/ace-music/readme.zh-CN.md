# ACE Music Agent Skill

```sh
npx skills add acedatacloud/skills --skill ace-music
```

选择正在使用的助手，安装后新开对话。

1. 登录[应用管理](https://platform.acedata.cloud/console/applications)，如无账号先注册。
2. 打开**通用应用**，如有提示先初始化通用应用。
3. 使用已保存的 Key。需要新 Key 时，请在通用应用中选择**创建 API Key**。受保护的 Key 只显示一次，请立即保存原始值。掩码无法用于调用。将原始密钥通过环境变量 `ACEDATACLOUD_API_TOKEN` 提供给助手进程。不要把密钥粘贴进对话或提交到代码仓库。

![通用应用 API KEY 复制按钮，标注 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[详细密钥指南](https://platform.acedata.cloud/documents/platform-credential-create) · [ACE Music 当前价格](https://platform.acedata.cloud/services/acemusic?tab=pricing)。已有通用应用或 ACE Music 应用密钥可直接使用；首次调用不需要创建独立凭证。

先问“ACE Music 能做什么？”即可阅读本地技能。创作时输入歌曲主题，或提供自己的标题、歌词和风格。还可以上传参考音频、翻唱一条自己的音轨或融合两至三条不同的音轨。创作歌词和导入参考音频分别计费。保存原任务 ID，可查询两首候选歌曲或恢复部分成功的音轨。[服务价格](https://platform.acedata.cloud/services/acemusic) · [接口示例](SKILL.md) · [English](README.md)

MIDI、图片和视频均可导入，并使用同一素材 ID 进行多次 v1.1 灵感创作。查询自己的任务、素材详情和素材历史免费，余额为零也可读取。可导入新素材或免费查询已有素材，再将可用素材的 ID 和类型交给灵感生成。图片过期后，重新导入原图并使用新的素材 ID。导入和生成单独计价。[操作和请求示例](SKILL.md#import-or-retrieve-a-reference-asset)
