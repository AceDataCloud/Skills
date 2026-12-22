# Service plugins for Kimi Code

Open the Ace publisher catalog in Kimi Code and select the service you need. Review the source and confirm installation, then run `/plugins list` to verify it. Set `ACEDATACLOUD_API_TOKEN` in the environment that launches Kimi. After installing or updating a plugin, run `/reload`, check the connection with `/mcp`, then run its `:check` command. The first check lists models, actions or usage instructions without generating media.

```text
/plugins marketplace https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json
```

| Adapter built here | Command example |
| --- | --- |
| [Face Transform](face-transform/) | `/face-transform-by-ace:transform Cartoonize the portrait at <image_url>` |
| [Fish Audio](fish-audio/) | `/fish-audio-by-ace:create Read "Welcome to our studio"` |
| [Flux](flux/) | `/flux-by-ace:create A watercolor landscape in a square frame` |
| [Grok Video](grok-video/) | `/grok-video-by-ace:create A boat drifting across a pond` |
| [Kling](kling/) | `/kling-by-ace:create Animate <image_url> with a slow pan` |
| [Midjourney](midjourney/) | `/midjourney-by-ace:create Imagine a lighthouse at dusk` |
| [MiniMax](minimax/) | `/minimax-by-ace:create A snow-covered road at sunrise` |
| [Qwen Image](qwen-image/) | `/qwen-image-by-ace:create Edit <image_url> to change the background` |
| [Suno](suno/) | `/suno-by-ace:create An instrumental piano melody` |
| [ACE Music](ace-music/) | `/ace-music-by-ace:check` |
| [Google Search](google-search/) | `/google-search-by-ace:check` |
| [GPT Image](gpt-image/) | `/gpt-image-by-ace:check` |
| [HappyHorse](happyhorse/) | `/happyhorse-by-ace:check` |
| [Nano Banana](nano-banana/) | `/nano-banana-by-ace:check` |
| [Seedance](seedance/) | `/seedance-by-ace:check` |
| [Seedream](seedream/) | `/seedream-by-ace:check` |
| [Veo](veo/) | `/veo-by-ace:check` |
| [Wan](wan/) | `/wan-by-ace:check` |

All 18 independently installable packages in the [publisher catalog](../kimi-code/marketplace.json) are built here. Use the [Ace Data Cloud model-provider configuration](https://platform.acedata.cloud/documents/kimi-code-integration?lang=zh-CN) for chat models.

## Build and release

Build a ZIP locally from the repository root, for example:

```sh
python3 platforms/kimi/packages.py build flux /tmp/flux.zip
```

Each archive contains one native Kimi adapter and an offline copy of its canonical guide from `skills/`. Changes to an adapter or the guide it bundles trigger a versioned release for that service. On a pull request, the workflow uploads installable test ZIPs as the `kimi-service-packages` artifact. On main, it verifies the new ZIPs with the Kimi CLI, publishes each GitHub Release, verifies its public download, and proposes one update to the publisher catalog. Merging the catalog PR makes those versions discoverable. Both direct installation and the Ace catalog work independently of Kimi's default Curated catalog.
