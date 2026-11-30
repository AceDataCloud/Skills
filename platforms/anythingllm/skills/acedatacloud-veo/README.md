# Veo for AnythingLLM

![Veo product icon](https://raw.githubusercontent.com/AceDataCloud/VeoMCP/47062c1c255f968c6e4ce77df3422ace9c9ac030/vscode/icon.png)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with Veo access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/veo/tasks` | Read the saved original task ID |
| `video` | `/veo/videos` | Paid request requiring confirmation and retain the original task ID |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. [Product API schema](https://docs.acedata.cloud/openapi/veo.json)

The source install folder uses `acedatacloud-veo`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
