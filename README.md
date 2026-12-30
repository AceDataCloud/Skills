# AceDataCloud Agent Skills

<p align="center">
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent_Skills-agentskills.io-blue" alt="Agent Skills"></a>
  <a href="https://platform.acedata.cloud?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen"><img src="https://img.shields.io/badge/API-platform.acedata.cloud-green" alt="Platform"></a>
  <a href="https://www.npmjs.com/package/@acedatacloud/skills"><img src="https://img.shields.io/npm/v/@acedatacloud/skills.svg" alt="npm"></a>
  <a href="https://github.com/AceDataCloud/Skills/actions"><img src="https://github.com/AceDataCloud/Skills/actions/workflows/validate.yml/badge.svg" alt="Validate"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-orange" alt="License"></a>
</p>

[Agent Skills](https://agentskills.io/) for [AceDataCloud](https://platform.acedata.cloud?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) AI services — music, image, video generation, LLM chat, web search, and more.

Compatible with **30+ AI coding agents** via the [agentskills.io](https://agentskills.io/) open standard: Claude Code, GitHub Copilot, Gemini CLI, OpenAI Codex, Cursor, Roo Code, Goose, and more.

The [Grok Build plugin index](platforms/grok-build/index.json) links each canonical Skill to its upstream marketplace submission. Record each PR as open, closed or merged. For accepted plugins, set `upstream_directory` to the directory in `cursor/plugins` on its default branch.

## First run from skills.sh

Choose the service you want, then install **that Skill only**. Each integration is maintained by **Ace Data Cloud** and uses your Ace API key; it is not published by the model or service vendor.

| Service | Official directory entry | Skill name | First-run guide |
|---|---|---|---|
| ACE Music | [ACE Music on skills.sh](https://skills.sh/acedatacloud/skills/ace-music) | `ace-music` | [English](skills/ace-music/README.md) / [简体中文](skills/ace-music/readme.zh-CN.md) |
| Suno | [Suno on skills.sh](https://skills.sh/acedatacloud/skills/suno-music) | `suno-music` | [English](skills/suno-music/README.md) / [简体中文](skills/suno-music/readme.zh-CN.md) |
| Seedance | [Seedance on skills.sh](https://skills.sh/acedatacloud/skills/seedance-video) | `seedance-video` | [English](skills/seedance-video/README.md) / [简体中文](skills/seedance-video/readme.zh-CN.md) |
| HappyHorse | [HappyHorse on skills.sh](https://skills.sh/acedatacloud/skills/happyhorse-video) | `happyhorse-video` | [English](skills/happyhorse-video/README.md) / [简体中文](skills/happyhorse-video/readme.zh-CN.md) |
| GPT Image | [GPT Image on skills.sh](https://skills.sh/acedatacloud/skills/gpt-image) | `gpt-image` | [English](skills/gpt-image/README.md) / [简体中文](skills/gpt-image/readme.zh-CN.md) |
| Nano Banana | [Nano Banana on skills.sh](https://skills.sh/acedatacloud/skills/nano-banana-image) | `nano-banana-image` | [English](skills/nano-banana-image/README.md) / [简体中文](skills/nano-banana-image/readme.zh-CN.md) |

For example, install Suno into your Codex project:

```bash
npx --yes skills@1.7.2 add acedatacloud/skills --skill suno-music -a codex --yes
npx --yes skills@1.7.2 list
```

Replace `codex` with your supported agent, such as `claude-code` or `cursor`. For Codex the files are copied to `.agents/skills/suno-music/`; start a fresh assistant session. No ClawHub account, OpenClaw installation or paired MCP server is required for this path. Installation itself does not generate media.

Follow the selected service's guide: **Ace registration/sign-in → Applications / General application → use a saved key or save one at issuance → make it available to the assistant process → check current price and submit once → query the same task ID if asynchronous**. The guides include real redacted Ace key-management images and service-specific request examples. A Skill cannot configure an environment variable or load `.env` automatically; follow your assistant's environment/secret settings. Never paste a key into a prompt.

The optional [`acedatacloud` account Skill](skills/acedatacloud/) can read public catalog/pricing without a key. Account-resource reads such as balance use the separate `ACEDATACLOUD_PLATFORM_TOKEN`; service generation uses `ACEDATACLOUD_API_TOKEN`. Neither the account Skill nor a model-provider configuration is a prerequisite for these service Skills.

## First run with ClawHub and OpenClaw

This example uses Suno. The same API-key steps apply to the other AceDataCloud image, video, music, chat, search, and face Skills. A ClawHub account installs Skills; an **AceDataCloud API key** authorizes API calls. They are separate credentials.

### 1. Install the Skill

Open [Suno on ClawHub](https://clawhub.ai/acedatacloud/skills/suno) and check that the publisher is **@acedatacloud**. Install the [ClawHub CLI](https://github.com/openclaw/clawhub/blob/main/docs/cli.md) if needed, then run:

```bash
npm install -g clawhub
clawhub install @acedatacloud/suno
clawhub list
```

Start a new OpenClaw session so it loads the installed Skill. The ClawHub names are shorter than the folders in this repository: for example, `@acedatacloud/suno` corresponds to [`skills/suno-music`](skills/suno-music/), and `@acedatacloud/nano-banana` to [`skills/nano-banana-image`](skills/nano-banana-image/). For other agents, use [Quick Install](#quick-install) below.

### 2. Get an AceDataCloud API key

New account? Register and sign in first. If the Applications page has no General application yet, choose **Initialize General Application**, then continue with the key steps below.

1. Sign in at [AceDataCloud → Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen). Create an account first if needed.
2. Open **General application** (initialize it if the console prompts you).
3. Use your saved key. If you need a new key, select **Create API Key** in your application. Protected keys are shown only once. Save the raw value privately when issued. A masked preview cannot authenticate requests.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[Detailed API key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current models and pricing](https://platform.acedata.cloud/models)

Copy the **key value only**. Do not include `Bearer ` or quotation marks when pasting into a credential field. A platform-management token beginning with `platform-` is for the [account-management Skill](skills/acedatacloud/), not for generation/search requests to `api.acedata.cloud`.

### 3. Make the key available to OpenClaw

Put this line in `~/.openclaw/.env` on the machine running the OpenClaw Gateway, replacing the placeholder with your key:

```dotenv
ACEDATACLOUD_API_TOKEN=your_api_key_here
```

OpenClaw [loads this global `.env` file](https://docs.openclaw.ai/help/faq/env-vars#how-does-openclaw-load-environment-variables) even when its Gateway runs as a service. Restart the Gateway and start a fresh session after changing it. Keep the file private (`chmod 600 ~/.openclaw/.env`) and never commit it or paste the key into a chat. For a direct terminal-only test, use `export ACEDATACLOUD_API_TOKEN="your_api_key_here"` in that terminal instead.

### 4. Submit once and inspect the result

Ask your agent to use the Suno Skill for the intended song, or run this synchronous example after checking [current Suno pricing](https://platform.acedata.cloud/services/suno?tab=pricing); generation is billable:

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

This terminal response is an excerpt from the [public Suno integration guide (简体中文)](https://platform.acedata.cloud/documents/suno-audios-integration), not a call run for this README; other fields are omitted. New calls return their own IDs and media. Play `data[].audio_url`; retain `data[].id` for follow-up processing.

For async submission or an interrupted connection, keep the original task ID and follow the [Suno task-completion procedure](skills/suno-music/SKILL.md#quick-start). Do not submit generation again to check progress. Other Skills have their own request examples and task endpoints in their `SKILL.md` files.

### 5. If the first run fails

| Symptom | Check |
|---|---|
| 401 / unauthorized | Check your saved application key. If you lost it, issue a replacement and verify it before revoking the old one. Confirm `ACEDATACLOUD_API_TOKEN` is available to the Gateway, and do not put `Bearer ` inside the key value. |
| 403 / no access | Check service access, key expiry and **Allowed APIs** for both submit and task lookup. If the key restricts source IPs, check the Gateway's or poller's public egress IP. A moderation rejection can also return 403; read the response before changing keys. |
| 400 / invalid request | Use the exact model and request shape in the Skill's current Quick Start. |
| 429 | Check the endpoint's rate limit and reduce request rate or concurrency. Trial accounts can run concurrent requests, subject to [available balance and rate limits](skills/_shared/authentication.md#concurrency-and-available-balance). Do not automatically retry a billable submit. |
| Pending, timeout, or 5xx | Query the existing task or request history before resubmitting. Share a task or trace ID with support, never the key. |

For more detail, see the [authentication guide](skills/_shared/authentication.md) and [task-polling guide](skills/_shared/async-tasks.md). Support: [dev@acedata.cloud](mailto:dev@acedata.cloud).

The general [ClawHub API guide](https://clawhub.ai/acedatacloud/skills/api-guide) is the entry point for agents that have not selected a service yet.

### Optional: create a dedicated credential

After the first run, choose **Manage Keys → Create** if a project needs its own API scope, spending limit or expiry. Follow the [detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create?lang=en); creating a new credential is not a prerequisite for using the General application key. A General key covers services enabled for the account, while a service-specific application key covers that service. If you restrict **Allowed APIs**, include every route the workflow calls; Suno generation and task lookup use `/suno/audios` and `/suno/tasks`. If you restrict source IPs, allow the public egress of both the submitter and the task poller.

## Available Skills

### AI Music & Audio

| Skill | Description |
|-------|-------------|
| [ace-music](skills/ace-music/) | Generate songs and lyrics, import MIDI, image or video references, cover or blend owned tracks, and retrieve ACE Music tasks and assets |
| [suno-music](skills/suno-music/) | Generate Suno music, lyrics, voice-linked covers, vocals, check audio availability or cloned-voice availability before follow-up processing, and edit/render versioned multitrack Studio projects |
| [producer-music](skills/producer-music/) | Generate music, covers, extend tracks, swap vocals with Producer |
| [fish-audio](skills/fish-audio/) | Fish text-to-speech, one-shot cloning, and persistent public voice models with account-scoped listing |

### 3D Modeling and Animation

| Skill | Description |
|-------|-------------|
| [tripo-3d](skills/tripo-3d/) | Generate, import, texture and convert 3D models, rig characters, retarget animations and retrieve tasks |

### AI Image Generation

| Skill | Description |
|-------|-------------|
| [gpt-image](skills/gpt-image/) | Generate and edit GPT Image 2.5/2.6 Flare or Sunburst images, including reverse/official variants, 2.6 animated GIFs and annotation-guided static edits |
| [midjourney-image](skills/midjourney-image/) | Private integration status and legacy imagine-request troubleshooting; not currently published |
| [flux-image](skills/flux-image/) | Generate/edit Flux images and generate FLUX 3 videos |
| [qwen-image](skills/qwen-image/) | Generate and edit images with Qwen Image 3 |
| [seedream-image](skills/seedream-image/) | Generate and edit images with ByteDance Seedream |
| [nano-banana-image](skills/nano-banana-image/) | Generate and edit via Nano Banana Images or Gemini Generate Content; Nano Banana 3 supports up to 8K, and the Images API supports transparent PNGs and raster layers |

### AI Video Generation

| Skill | Description |
|-------|-------------|
| [luma-video](skills/luma-video/) | Generate videos with Luma Dream Machine |
| [sora-video](skills/sora-video/) | Retired integration guidance; not currently published |
| [veo-video](skills/veo-video/) | Generate videos with Google Veo (native audio) |
| [kling-video](skills/kling-video/) | Generate Kling videos, Turbo, multishot, commerce and owned asset references |
| [hailuo-video](skills/hailuo-video/) | Generate videos with Hailuo / MiniMax |
| [minimax-video](skills/minimax-video/) | Generate MiniMax-H3 videos (768P/2K) and poll tasks to confirmed success |
| [grok-video](skills/grok-video/) | Generate Grok videos from text or images and query the final task |
| [magi](skills/magi/) | Generate MAGI-2 videos from text, frames or mixed reference media and retrieve existing tasks |
| [wan-video](skills/wan-video/) | Generate or edit with Wan 2.6 Reference Flash, Wan 2.7, Wan 3 and HappyWan |
| [happyhorse-video](skills/happyhorse-video/) | Generate and edit videos with Happy Horse |
| [seedance-video](skills/seedance-video/) | Generate dance/motion videos with ByteDance Seedance |
| [maestro-video](skills/maestro-video/) | Produce complete videos from a brief with script, media, voiceover, captions, and editing — one language per task |
| [capability-spotlight-video](skills/capability-spotlight-video/) | Produce a recurring, evidence-led Ace Data Cloud capability video series with topic/demo/style/layout/voice rotation |

### AI Chat & Tools

| Skill | Description |
|-------|-------------|
| [ai-chat](skills/ai-chat/) | Unified LLM gateway — General/Coding Plan key setup for coding clients; Claude Opus/Sonnet 5.6, Gemini Helium, DeepSeek Flash 1214 and MiniMax M4 compatibility across Chat Completions, Messages and Responses; native Claude Messages, native Gemini audio analysis with opt-in thinking summaries and Gemini Responses/Messages workflows, OpenAI-compatible chat with public `/v1` aliases, GPT-6.3 Astra reasoning, GLM 5.4/5.3 Flash/FlashX text and image inputs, embeddings, stateful conversations with free management and confirmed public snapshot sharing, and searchable, account-bound scheduled agent tasks with timing jitter, automatic trigger probability and selected-account manual runs (50+ models) |
| [google-search](skills/google-search/) | Search the web, images, news, maps, places, and videos via Google, with optional destination-link resolution |
| [tgstat](skills/tgstat/) | Discover and analyze public Telegram channels/groups using a connected username as the default target |
| [face-transform](skills/face-transform/) | Face analysis, beautification, age/gender transform, swap, cartoon |
| [short-url](skills/short-url/) | Create short URLs |
| [onepage-pdf](skills/onepage-pdf/) | Convert an HTML page into one tall single-page PDF — no pagination breaks (local, no token) |
| [apple-notes](skills/apple-notes/) | Manage Apple Notes on macOS — create, search, read, export, and organize notes (macOS-only, local, no token) |
| [acedatacloud](skills/acedatacloud/) | Manage your AceDataCloud account — scoped OAuth access and scoped personal tokens, balance, usage/spend, API key inventory and opt-in private console handoff, services, region-aware public catalog discovery and document navigation, personal gift-card batches (console or REST), orders including eligible exclusive packages, announcements, and submitted, peer-reviewed blog publishing via MCP / REST (article/video drafts and review threads) |
| [ace-recharge-card](skills/ace-recharge-card/) | Fulfill a configured seller’s paid Envar order with one unused recharge key and redemption instructions |

### Connectors

These skills drive third-party connectors users wire up at [studio.acedata.cloud/console/connectors](https://studio.acedata.cloud/console/connectors?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen). Each declares the OAuth / BYOC connection it needs in `connections:` frontmatter; the [aichat2](https://chat.acedata.cloud) runtime injects the matching access token into the sandbox before the skill's `Bash` calls run.

| Skill | Description | Connection |
|-------|-------------|------------|
| [github](skills/github/) | GitHub issues, pull requests, repos, code search, and Actions via `gh` CLI | `github` |
| [gitlab](skills/gitlab/) | GitLab issues, MRs, projects, pipelines via the `glab` CLI | `gitlab` |
| [google-drive](skills/google-drive/) | List, search, and read Google Drive files via the Drive v3 REST API | `google/drive` |
| [google-gmail](skills/google-gmail/) | Read, search, and triage Gmail messages via the Gmail v1 REST API | `google/gmail` |
| [google-calendar](skills/google-calendar/) | Read calendar events, agenda, and free-busy windows via Calendar v3 | `google/calendar` |
| [google-tasks](skills/google-tasks/) | List and inspect Google Tasks via the Tasks v1 REST API | `google/tasks` |
| [microsoft-onedrive](skills/microsoft-onedrive/) | List and read OneDrive files via the Microsoft Graph API | `microsoft/onedrive` |
| [microsoft-outlook](skills/microsoft-outlook/) | Read Outlook mail, calendar events, and contacts via Microsoft Graph | `microsoft/outlook` |
| [notion](skills/notion/) | Read and search Notion pages, databases, and blocks | `notion` |
| [slack](skills/slack/) | Search public channels, read joined conversations, and send confirmed bot messages | `slack` |
| [weibo](skills/weibo/) | Read and publish Weibo posts, photos and videos | `weibo` (Cookie or paired browser) |
| [wechat-official-account](skills/wechat-official-account/) | Manage WeChat MP drafts, articles, materials, image posts and videos | `wechat` (AppID or paired browser) |
| [personal-wechat](skills/personal-wechat/) | Operate a personal WeChat account through a self-hosted Wisdom service | `personalwechat` (BYOC) |
| [didi-ride](skills/didi-ride/) | Book DiDi rides, estimate fares, query/cancel orders, plan routes via the DiDi MCP | `didi` (BYOC) |
| [wecom](skills/wecom/) | WeCom (企业微信) self-built app — contacts, app messages, WeDoc, schedules, meetings | `wecom` (BYOC) |
| [tencent-docs](skills/tencent-docs/) | Create / read / list / search / manage Tencent Docs — docs, sheets, slides, mind maps, flowcharts | `tencentdocs` (BYOC) |
| [tgstat](skills/tgstat/) | Public Telegram source discovery, rankings, and audience research | `tgstat` (BYOC username) |
| [linkedin-company-page](skills/linkedin-company-page/) | Publish and verify company Page posts using approved LinkedIn organization permissions | `linkedin/company-page` (OAuth; approval gated) |
| [yandex-webmaster](skills/yandex-webmaster/) | Read Yandex verified sites and popular search queries | `yandexwebmaster` (BYOC) |
| [yandex-metrica](skills/yandex-metrica/) | Read Yandex traffic by country, source, and UTM | `yandexmetrica` (BYOC) |
| [postman-publisher](skills/postman-publisher/) | Sync reviewed API collections to an owned public Postman workspace | `postmanpublisher` (BYOC) |
| [whatsapp-business](skills/whatsapp-business/) | Inspect approved templates and send a single opted-in Cloud API message | `whatsappbusiness` (BYOC; gated) |

The [content-fanout](skills/content-fanout/) playbook prepares channel-specific
drafts from a canonical source and uses only explicitly selected, connected
publishing skills. It requires human review and does not provide unattended
bulk posting.

### Chinese article publishing

HTTP skills use encrypted login cookies and execute directly in the cloud sandbox;
the ACE extension is needed to capture the login initially. Douyin, SSPAI and Huawei
Cloud Blog still require a paired online browser device. HTTP saves below stop at
a draft (Douban creates a private post); no public-article success is implied.

| Skill | Platform | Execution / limit |
|-------|----------|-------------------|
| [jianshu](skills/jianshu/) | 简书 | HTTP; article draft |
| [douyin](skills/douyin/) | 抖音 | Local browser |
| [netease](skills/netease/) | 网易号 | HTTP; article draft |
| [tencentcloud-community](skills/tencentcloud-community/) | 腾讯云开发者社区 | HTTP; article draft |
| [aliyun-community](skills/aliyun-community/) | 阿里云开发者社区 | HTTP; article draft |
| [sohu](skills/sohu/) | 搜狐号 | HTTP; article draft |
| [sspai](skills/sspai/) | 少数派 | Local browser |
| [infoq](skills/infoq/) | InfoQ 写作社区 | HTTP; article draft |
| [huaweicloud-blog](skills/huaweicloud-blog/) | 华为云开发者博客 | Local browser |
| [douban](skills/douban/) | 豆瓣日记 | HTTP; private note (not draft) |
| [volcengine-community](skills/volcengine-community/) | 火山引擎开发者社区 | HTTP; article draft |
| [modelscope](skills/modelscope/) | 魔搭社区 | HTTP; body-only draft, title completed in editor |
| [baijiahao](skills/baijiahao/) | 百家号 | HTTP; HTML draft |

See [coverage and source evidence](plans/publishing-connectors-20261109.md).

## Prerequisites

AceDataCloud API Skills need an API key from [Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen). Follow the [first-run steps](#first-run-with-clawhub-and-openclaw) for the exact UI path, key restrictions, OpenClaw environment setup, and a complete example. Local-only Skills such as `onepage-pdf` and `apple-notes` do not use an AceDataCloud API key; the `acedatacloud` account-management Skill uses a separate platform token.

## Quick Install

**One command** to install skills into your project — works with all agents:

```bash
# Install all skills (for any agentskills.io-compatible agent)
npx skills add acedatacloud/skills --skill '*' --yes

# Install specific skills only
npx skills add acedatacloud/skills --skill suno-music --skill flux-image --yes
```

The [`skills` CLI](https://github.com/vercel-labs/skills) auto-detects your agent and installs to the correct path.

## Usage by Platform

### Claude Code

**Option A: `skills` CLI (recommended)**

```bash
# Install all skills for Claude Code
npx skills add acedatacloud/skills --skill '*' -a claude-code --yes

# Install specific skills
npx skills add acedatacloud/skills --skill suno-music -a claude-code --yes
```

Skills are symlinked into `.claude/skills/` and auto-discovered by Claude Code.

**Option B: Plugin Marketplace**

```
/plugin marketplace add acedatacloud/skills
/plugin install acedatacloud-ai-media@acedatacloud-skills
/plugin install acedatacloud-ai-tools@acedatacloud-skills
```

**Option C: npm package**

```bash
npx @acedatacloud/skills install --target .claude/skills
```

**Option D: Manual copy**

```bash
git clone https://github.com/AceDataCloud/Skills.git
cp -r Skills/skills/* .claude/skills/
```

### GitHub Copilot

```bash
npx skills add acedatacloud/skills --skill '*' -a github-copilot --yes
```

### Gemini CLI

```bash
npx skills add acedatacloud/skills --skill '*' -a gemini-cli --yes
```

### Kimi Code

Open the Ace Data Cloud plugin catalog in Kimi Code:

```text
/plugins marketplace https://raw.githubusercontent.com/AceDataCloud/Skills/main/platforms/kimi-code/marketplace.json
```

Select a service, review its source and permissions, then confirm the installation. Each plugin uses its own setup instructions. [Kimi Code plugin guide](https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/customization/plugins.md#custom-marketplace-json)

See the [Kimi Code integration guide](platforms/kimi/README.md) for service commands, API key setup, and the existing chat model-provider configuration.

### OpenAI Codex

[Native Codex plugins for Veo, Google Search, Seedream, and Wan](platforms/codex/README.md) can be installed individually from the author catalog.

```bash
npx skills add acedatacloud/skills --skill '*' -a codex --yes
```

### WeKnora

Follow the [English setup guide](platforms/weknora/README.md) or [中文指南](platforms/weknora/README.zh-CN.md) for the current stable version: import a secret-free Suno MCP example, add your Ace key privately, sync tools, build a minimal Agent conversation, and query the same task ID to its final audio URL. The guide maps 17 named services to their reusable Skills.

### Cursor

```bash
npx skills add acedatacloud/skills --skill '*' -a cursor --yes
```

### Roo Code

```bash
npx skills add acedatacloud/skills --skill '*' -a roo --yes
```

### Goose

```bash
npx skills add acedatacloud/skills --skill '*' -a goose --yes
```

### Windsurf

```bash
npx skills add acedatacloud/skills --skill '*' -a windsurf --yes
```

### Cline

```bash
npx skills add acedatacloud/skills --skill '*' -a cline --yes
```

### Other Agents

The `skills` CLI supports 40+ agents. Use `npx skills add --help` to see all options, or install to the universal `.agents/skills/` path:

```bash
npx skills add acedatacloud/skills --skill '*' --yes
```

## Pairing Skills with MCP Servers

Skills provide **knowledge** (when to use, parameters, gotchas). MCP servers provide **tools** (executable functions the agent can call). Together they give the best experience.

| Skill | MCP Server | Install | Hosted Endpoint |
|-------|-----------|---------|-----------------|
| tripo-3d | [mcp-tripo](https://pypi.org/project/mcp-tripo/) | `uvx mcp-tripo` | — |
| ace-music | [mcp-acemusic](https://pypi.org/project/mcp-acemusic/) | `uvx mcp-acemusic` | `https://acemusic.mcp.acedata.cloud/mcp` |
| suno-music | [mcp-suno](https://pypi.org/project/mcp-suno/) | `pip install mcp-suno` | `https://suno.mcp.acedata.cloud/mcp` |
| google-search | [mcp-serp](https://pypi.org/project/mcp-serp/) | `pip install mcp-serp` | `https://serp.mcp.acedata.cloud/mcp` |
| flux-image | [mcp-flux-pro](https://pypi.org/project/mcp-flux-pro/) | `pip install mcp-flux-pro` | `https://flux.mcp.acedata.cloud/mcp` |
| kling-video | [mcp-kling](https://pypi.org/project/mcp-kling/) | `pip install mcp-kling` | `https://kling.mcp.acedata.cloud/mcp` |
| luma-video | [mcp-luma](https://pypi.org/project/mcp-luma/) | `pip install mcp-luma` | `https://luma.mcp.acedata.cloud/mcp` |
| veo-video | [mcp-veo](https://pypi.org/project/mcp-veo/) | `pip install mcp-veo` | `https://veo.mcp.acedata.cloud/mcp` |
| qwen-image | [mcp-qwen-image](https://pypi.org/project/mcp-qwen-image/) | `pip install mcp-qwen-image` | `https://qwen-image.mcp.acedata.cloud/mcp` |
| grok-video | [mcp-grok](https://pypi.org/project/mcp-grok/) | `pip install mcp-grok` | `https://grok.mcp.acedata.cloud/mcp` |
| seedream-image | [mcp-seedream-pro](https://pypi.org/project/mcp-seedream-pro/) | `pip install mcp-seedream-pro` | `https://seedream.mcp.acedata.cloud/mcp` |
| seedance-video | [mcp-seedance](https://pypi.org/project/mcp-seedance/) | `pip install mcp-seedance` | `https://seedance.mcp.acedata.cloud/mcp` |
| happyhorse-video | [mcp-happyhorse](https://pypi.org/project/mcp-happyhorse/) | `pip install mcp-happyhorse` | `https://happyhorse.mcp.acedata.cloud/mcp` |
| maestro-video | [mcp-maestro](https://pypi.org/project/mcp-maestro/) | `pip install mcp-maestro` | `https://maestro.mcp.acedata.cloud/mcp` |
| nano-banana-image | [mcp-nanobanana-pro](https://pypi.org/project/mcp-nanobanana-pro/) | `pip install mcp-nanobanana-pro` | `https://nanobanana.mcp.acedata.cloud/mcp` |
| short-url | [mcp-shorturl](https://pypi.org/project/mcp-shorturl/) | `pip install mcp-shorturl` | `https://shorturl.mcp.acedata.cloud/mcp` |
| wan-video | [mcp-wan](https://pypi.org/project/mcp-wan/) | `pip install mcp-wan` | `https://wan.mcp.acedata.cloud/mcp` |
| acedatacloud | [mcp-acedatacloud](https://pypi.org/project/mcp-acedatacloud/) | `pip install mcp-acedatacloud` | `https://mcp.acedata.cloud/mcp` |
| minimax-video | `mcp-minimax` | `pip install mcp-minimax` | `https://minimax.mcp.acedata.cloud/mcp` |

**Using hosted MCP endpoints in Claude Code** (no local install needed):

Merge into the project's `.mcp.json`, preserve existing services, and start Claude Code from a terminal with `ACEDATACLOUD_API_TOKEN` set. Review the service approval prompt, then run `/mcp` to verify connection and loaded tools. See [shared MCP setup](skills/_shared/mcp-servers.md) for Amp's configuration and approval checks.

```json
{
  "mcpServers": {
    "suno": {
      "type": "http",
      "url": "https://suno.mcp.acedata.cloud/mcp",
      "headers": {
        "Authorization": "Bearer ${ACEDATACLOUD_API_TOKEN}"
      }
    }
  }
}
```

## Quick Example

Ask your AI agent:

> "Generate a lo-fi hip hop track with rain sounds using Suno"

The agent will:
1. Read the `suno-music` skill to understand the API
2. Call the Suno MCP server (if configured) or guide you through the API call
3. Handle task polling until the music is ready
4. Return the audio URL

## Contributing

We welcome contributions! To add a new skill:

1. Create a directory under `skills/` matching the skill name
2. Add a `SKILL.md` following the [Agent Skills specification](https://agentskills.io/specification)
3. Use the [template](template/SKILL.md) as a starting point
4. Reference shared files (`../_shared/authentication.md`, `../_shared/async-tasks.md`, `../_shared/mcp-servers.md`) instead of duplicating common sections
5. Submit a pull request — CI will validate your skill format

**Note:** `.agents/skills/` and `.github/skills/` are symlinks to `skills/` — do not modify files via those paths.

The existing ClawHub-only `@acedatacloud/api-guide` listing is maintained in [`clawhub/api-guide/SKILL.md`](clawhub/api-guide/SKILL.md). Its general onboarding instructions are kept separate from the service Skills in `skills/`.

For a reviewed update to an existing listing, follow the [ClawHub maintenance guide](clawhub/README.md). The publishing helper previews one explicit listing by default and pins its source commit.

## License

[Apache-2.0](LICENSE)

## Daily capability updates

PlatformBackend `ecosystem.py` is the only scheduled coordinator.
One daily Kubernetes Job reviews Backend docs and API changes with Claude Code,
updates existing files, and creates or updates one reviewable PR per repository.
It never merges PRs or duplicates the Backend guide tree. Normal CI and review
remain required; publication and sub-repository mirroring run after merge.
