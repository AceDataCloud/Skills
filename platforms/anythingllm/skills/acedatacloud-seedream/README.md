# Seedream for AnythingLLM

![Seedream product icon](https://cdn.acedata.cloud/9egrbn.png)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with Seedream access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/seedream/tasks` | Read the saved original task ID |
| `generate` | `/seedream/images` | Paid request requiring confirmation and retain the original task ID |
| `edit` | `/seedream/images` | Paid request requiring confirmation and retain the original task ID |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. [Product API schema](https://docs.acedata.cloud/openapi/seedream.json)

A text-to-image request can use `operation: generate` with `{"model":"doubao-seedream-5-5-261028","prompt":"A book cover"}`. For an edit, add an HTTPS image reference. This Skill supports asynchronous image links for generation, edits and image sets. Use the Product API for streaming, Base64 output or layer decomposition.

The source install folder uses `acedatacloud-seedream`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
