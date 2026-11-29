---
name: wan
description: Create Wan videos from text or reference images and retrieve the original task through Ace Data Cloud.
license: Apache-2.0
---

# Wan

Start with `wan_list_models`, `wan_list_actions`, and `wan_list_resolutions` to check the model and input options. For a requested generation, use `wan_generate_video` for text or `wan_generate_video_from_image` for a supported image reference. Use the connected tool schema to check model-specific fields. Keep the original task ID and use `wan_get_task` for status or `wan_get_tasks_batch` for several existing IDs. Generation consumes Ace Data Cloud credits.

Use [Applications](https://platform.acedata.cloud/console/applications?utm_source=claude&utm_medium=referral&utm_campaign=evergreen) to create a dedicated token, enter it in the masked plugin setting, and review [current prices](https://platform.acedata.cloud/models?utm_source=claude&utm_medium=referral&utm_campaign=evergreen) before generation. Keep the token out of prompts and project files.

先查模型、动作与分辨率，再确认参考输入和费用。用提交返回的原任务 ID 查询该任务。
