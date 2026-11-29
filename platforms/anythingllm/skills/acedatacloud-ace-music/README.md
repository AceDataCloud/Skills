# ACE Music for AnythingLLM

![ACE Music product icon](https://cdn.acedata.cloud/acemusic-icon-52deddfc87b9.png)

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with ACE Music access into the password field. [Application keys](https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen)

| Operation | Endpoint | Behavior |
| --- | --- | --- |
| `lookup` | `/acemusic/tasks` | Read the saved original task ID |
| `audio` | `/acemusic/audios` | Paid request requiring confirmation and retain the original task ID |
| `lyrics` | `/acemusic/lyrics` | Paid request requiring confirmation |
| `import_reference` | `/acemusic/assets` | Paid request requiring confirmation and retain the original task ID |
| `read_reference` | `/acemusic/assets` | Read owned reference metadata |
| `list_references` | `/acemusic/assets` | Read owned reference metadata |

For `lookup`, pass the original task ID and use `{}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint. [Product API schema](https://docs.acedata.cloud/openapi/acemusic.json)

The source install folder uses `acedatacloud-ace-music`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
