---
name: midjourney-by-acedatacloud
description: Use Midjourney tools to generate, edit, blend, describe or transform images, animate a reference image, and check original Midjourney tasks.
license: Apache-2.0
---

# Midjourney

1. Use `midjourney_list_actions` and `midjourney_get_prompt_guide` to choose an operation. Use `midjourney_imagine` for text to image, `midjourney_with_reference` for an image-guided prompt, or `midjourney_blend` for multiple reference images. Use `midjourney_edit` for an edit and `midjourney_describe` to describe an image.
2. A transform such as upscale or variation uses `midjourney_transform` with the original output image ID and a supported action from `midjourney_list_transform_actions`. Use `midjourney_get_seed` when the user asks for an existing image's seed.
3. Use `midjourney_generate_video` to animate a reference image. Use `midjourney_extend_video` with the video ID of an existing Midjourney result when an extension is requested. `midjourney_translate` and `midjourney_shorten` are optional prompt operations.
4. Check the current service price before submitting billable operations. Save the returned `task_id` and use `midjourney_get_task` or `midjourney_get_tasks_batch` for status. Return completed media or descriptions. After a timeout, query the original task before considering a new submission.

See the [current service details](https://platform.acedata.cloud/services/d87e5e99-b797-4ade-9e73-b896896b0461).
