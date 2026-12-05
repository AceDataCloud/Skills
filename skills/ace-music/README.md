# ACE Music Agent Skill

```sh
npx skills add acedatacloud/skills --skill ace-music
```

Select your agent and start a fresh session.

1. Sign in at [Applications](https://platform.acedata.cloud/console/applications), registering first if needed.
2. Open **General application** (initialize it if prompted).
3. Copy **API KEY** using the button marked **1** below, then provide the raw key to the agent process as `ACEDATACLOUD_API_TOKEN`. Never paste it into a prompt or commit it.

![General application API KEY copy button, marked 1](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

[Detailed key guide](https://platform.acedata.cloud/documents/platform-credential-create) · [Current ACE Music pricing](https://platform.acedata.cloud/services/acemusic?tab=pricing). An existing General application or ACE Music application key is sufficient; creating a dedicated credential is optional after the first run.

Ask “What can I do with ACE Music?” to read the installed instructions. For a song, use an idea or your own title, lyrics and style. The agent can upload a reference, cover an owned track or blend two different owned tracks. Generating lyrics and uploading a reference incur separate charges. Save the task ID and retrieve it to check the two candidates or recover a partial result. [Service price](https://platform.acedata.cloud/services/acemusic) · [API examples](SKILL.md) · [中文](readme.zh-CN.md)

MIDI and video are available for import and reference generation. Image imports and generation from an image currently return HTTP 503. Existing image assets can still be retrieved or listed. Task queries, asset details and asset history are free for your own resources, even at zero balance. Import once, or select an available item from free asset history, then submit an idea with its ID and type. Each new generation and successful import is priced separately. [Workflow and request examples](SKILL.md#import-or-retrieve-a-reference-asset)
