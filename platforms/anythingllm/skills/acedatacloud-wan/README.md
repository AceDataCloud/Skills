# Wan for AnythingLLM

![Wan product icon](https://cdn.acedata.cloud/a033884259.png)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with Wan access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/wan/tasks` | Read the saved original task ID |
| `video` | `/wan/videos` | Paid request requiring confirmation and retain the original task ID |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. [Product API schema](https://docs.acedata.cloud/openapi/wan.json)

Prime models are `happywan-prime` (HappyWan inputs) and `wan3.0-video-prime` (Wan 3 inputs). HappyWan Standard accepts model `happywan`, typed media, 2–45 seconds, and optional reference_task_type, return_last_frame and output_format. A Wan 2.6 request can use `operation: video` with `{"model":"wan2.6-t2v","action":"text2video","prompt":"A horse at sunrise"}`. For Wan 3.0, use `wan3.0-video` and supply `media` for frame or reference input. The model infers the workflow from those media entries.

The source install folder uses `acedatacloud-wan`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
