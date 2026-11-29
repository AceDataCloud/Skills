# ACE Music Agent Skill

```sh
npx skills add acedatacloud/skills --skill ace-music
```

选择正在使用的助手，安装后新开对话。

登录[应用列表](https://platform.acedata.cloud/console/applications)，打开**通用应用**，点击 **API KEY** 一栏右侧的复制按钮。

![获取 Ace Data Cloud API Key](https://cdn.acedata.cloud/dvc3cg.jpg)

将原始 Key 通过环境变量 `ACEDATACLOUD_API_TOKEN` 提供给助手进程。如果使用受限密钥，请确认可访问 ACE Music 歌曲、歌词和任务 API。

先问“ACE Music 能做什么？”即可阅读本地技能。创作时输入歌曲主题，或提供自己的标题、歌词和风格。还可以上传参考音频、翻唱一条自己的音轨或融合两条不同的音轨。创作歌词和导入参考音频分别计费。保存原任务 ID，可查询两首候选歌曲或恢复部分成功的音轨。[服务价格](https://platform.acedata.cloud/services/acemusic) · [接口示例](SKILL.md) · [English](README.md)

MIDI 和视频目前可用于导入和参考生成。图片导入和引用图片生成歌曲暂时返回 HTTP 503，已有图片素材的详情和历史仍可查询。请给密钥授权访问素材 API。可导入新素材或免费查询已有素材，再将可用素材的 ID 和类型交给灵感生成。导入和生成单独计价。[操作和请求示例](SKILL.md#import-or-retrieve-a-reference-asset)
