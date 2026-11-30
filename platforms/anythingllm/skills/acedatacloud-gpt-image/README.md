# GPT Image for AnythingLLM

![GPT Image product icon](https://raw.githubusercontent.com/AceDataCloud/GPTImageDify/6916f7f1ee7fdb9531abf1c3ef1c57a34061eaf7/_assets/icon.png)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with GPT Image access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/openai/tasks` | Read the saved original task ID |
| `generate` | `/openai/images/generations` | Paid request requiring confirmation and retain the original task ID |
| `edit` | `/openai/images/edits` | Paid request requiring confirmation and retain the original task ID |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. GPT Image uses the URL response format. [Product API schema](https://docs.acedata.cloud/openapi/openai.json)

The source install folder uses `acedatacloud-gpt-image`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
