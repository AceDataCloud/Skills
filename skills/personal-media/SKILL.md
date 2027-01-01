---
name: personal-media
description: >
  Organize personal articles, ideas, images, audio, and videos under
  ~/Documents/PersonalContent, then prepare and distribute selected content
  through the user's available computer, browser, and platform connections.
when_to_use: |
  Use when the user asks to write, organize, edit, adapt, publish, distribute,
  or review personal content across one or more media platforms.
license: Apache-2.0
metadata:
  author: acedatacloud
  version: "0.2"
---

# Personal media

Keep this Skill generic. Do not put a person's name, account handle, account
ID, credential, or platform-specific account configuration in the Skill.

## Private content directory

Use `~/Documents/PersonalContent` as the default root. Respect an existing
directory layout when one is already present. Create only the folders needed by
the current task.

```text
~/Documents/PersonalContent/
├── ideas/
├── articles/
├── images/
├── audio/
├── videos/raw/
├── videos/edited/
├── videos/covers/
├── videos/captions/
├── drafts/
├── published/
└── runs/
```

Use a dated or descriptive subfolder for each piece of content. Keep the
original source, edited versions, media, drafts, and publication records
together. Do not store passwords, tokens, cookies, or full private
communications in this directory.

## Workflow

1. When the user gives an idea or source, save the original material under
   `ideas/` or `articles/` and keep the original wording intact.
2. When the user asks for an article, create the article and save the Markdown
   source under `articles/`. Put generated images, audio, video, and captions in
   their matching folders.
3. When the user asks for a video, keep source footage in `videos/raw/`, final
   files in `videos/edited/`, covers in `videos/covers/`, and subtitles in
   `videos/captions/`.
4. Before a public send, prepare platform-appropriate drafts and show the
   selected targets, text, media, and visibility. Preserve the user's meaning
   and do not copy a long article unchanged to every platform.
5. After the user confirms the requested send, use the available computer,
   browser, API connection, or platform tool. Follow the platform's visible
   login, upload, review, and confirmation steps. If a platform is unavailable,
   leave that item in `drafts/` and report the missing access.
6. Save the returned post URL, draft URL, or platform status under the content's
   folder in `published/` or `runs/`. Never invent a URL or claim success from
   an intermediate upload response.

## Invocation examples

```text
调用 personal-media，把这段想法整理成文章，保存到 PersonalContent。

调用 personal-media，把这篇文章改成适合几个指定平台的版本，先只生成预览。

调用 personal-media，把确认后的文章和视频逐个平台发送，并保存每个平台的结果。
```

The Skill provides the organization and workflow. Platform-specific execution
comes from the current Codex tools, connected services, or browser sessions.
Do not require a separate platform Skill when the current computer or browser
tools can complete the requested operation.
