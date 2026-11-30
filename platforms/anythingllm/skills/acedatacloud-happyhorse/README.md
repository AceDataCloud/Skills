# HappyHorse for AnythingLLM

![HappyHorse product icon](https://cdn.acedata.cloud/e58fce2811.jpg)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with HappyHorse access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/happyhorse/tasks` | Read the saved original task ID |
| `generate` | `/happyhorse/videos` | Paid request requiring confirmation and retain the original task ID |
| `image_to_video` | `/happyhorse/videos` | Paid request requiring confirmation and retain the original task ID |
| `reference_to_video` | `/happyhorse/videos` | Paid request requiring confirmation and retain the original task ID |
| `edit_video` | `/happyhorse/videos` | Paid request requiring confirmation and retain the original task ID |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. [Product API schema](https://docs.acedata.cloud/openapi/happyhorse.json)

A text-to-video request can use `operation: generate` with `{"model":"happyhorse-1.1-t2v","prompt":"A horse at sunrise"}`. For other workflows select the corresponding model and supply the image or video inputs described in the schema.

The source install folder uses `acedatacloud-happyhorse`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
