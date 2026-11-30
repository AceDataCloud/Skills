# Nano Banana for AnythingLLM

![Nano Banana product icon](https://raw.githubusercontent.com/AceDataCloud/NanoBananaMCP/c2c2c53e4da509dbc591b552757c82bf0baf1eb4/vscode/icon.png)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with Nano Banana access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/nano-banana/tasks` | Read the saved original task ID |
| `generate` | `/nano-banana/images` | Paid request requiring confirmation and retain the original task ID |
| `edit` | `/nano-banana/images` | Paid request requiring confirmation and retain the original task ID |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. [Product API schema](https://docs.acedata.cloud/openapi/nano-banana.json)

The source install folder uses `acedatacloud-nano-banana`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
