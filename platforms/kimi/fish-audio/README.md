# Fish Audio for Kimi Code

Synthesize speech from text using a Fish Audio voice and retrieve the audio. 使用 Fish Audio 音色将文字转成语音，并取回生成的音频。

Install **Fish Audio** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/fish-audio-by-ace:check`.
2. For an authorized operation, try `/fish-audio-by-ace:create Read “Hello, welcome to our studio” slowly.`
3. Use `/fish-audio-by-ace:status <task_id>` to retrieve the original task.

Requests go to `https://fish.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/fish-audio)
