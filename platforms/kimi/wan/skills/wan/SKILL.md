---
name: wan
description: Generate Wan videos with text, frames, or references and retrieve the original task.
---

Use the declared Wan MCP tools. Use the Wan 3 all-in-one tool for Wan 3. For Wan 2.7 or Wan 2.6 Reference Flash, verify that a connected tool accepts the exact model and its inputs; the Wan 3 tool name does not imply support. If the tool cannot express the request, use the [public Wan API guide (简体中文)](https://platform.acedata.cloud/documents/wan-videos-integration?lang=zh-CN) instead of substituting a model. Query the original task ID for the result.

Read the current schema and model choices before submitting. If the user asks only for task status or reference information, use the corresponding query or reference tool. For a requested generation, submit once and save the returned task ID. Report errors or a pending task using the original service response.

The release bundles the [canonical service guide](../../references/wan-video/SKILL.md). In a source checkout, see the [shared Skill](https://github.com/AceDataCloud/Skills/tree/main/skills/wan-video). Use the tools in this plugin’s manifest for Kimi requests.
