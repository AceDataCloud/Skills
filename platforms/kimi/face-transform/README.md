# Face Transform for Kimi Code

Analyze facial landmarks and apply portrait edits to image URLs. 检测人脸关键点，或对图片中的人像进行美颜、年龄调整和卡通化。

Install **Face Transform** from the [Ace publisher catalog](https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json) after its release, then run `/reload`. Export `ACEDATACLOUD_API_TOKEN` in the environment that starts Kimi. Get your service API key and check access in [Applications](https://platform.acedata.cloud/console/applications?utm_source=kimi_code&utm_medium=referral&utm_campaign=evergreen).

1. Check setup with `/face-transform-by-ace:check`.
2. For an authorized operation, try `/face-transform-by-ace:transform Cartoonize the portrait at <image_url>.`
3. The response contains the analysis or transformed image directly.

Requests go to `https://face.mcp.acedata.cloud/mcp`. The [manifest](kimi.plugin.json) lists the allowed tools. Billing follows your Ace Data Cloud account. [Service guide](https://github.com/AceDataCloud/Skills/tree/main/skills/face-transform)
