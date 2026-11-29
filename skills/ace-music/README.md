# ACE Music Agent Skill

```sh
npx skills add acedatacloud/skills --skill ace-music
```

Select your agent and start a fresh session. Give the agent process an `ACEDATACLOUD_API_TOKEN` from [Applications](https://platform.acedata.cloud/console/applications). Enable ACE Music audio, lyrics and task APIs on that key.

Ask “What can I do with ACE Music?” to read the installed instructions. For a song, use an idea or your own title, lyrics and style. The agent can upload a reference, cover an owned track or blend two different owned tracks. Generating lyrics and uploading a reference incur separate charges. Save the task ID and retrieve it to check the two candidates or recover a partial result. [Service price](https://platform.acedata.cloud/services/acemusic) · [API examples](SKILL.md) · [中文](readme.zh-CN.md)

MIDI and video are available for import and reference generation. Image imports and generation from an image currently return HTTP 503. Existing image assets can still be retrieved or listed. Grant your key access to ACE Music Assets. Import once, or select an available item from free asset history, then submit an idea with its ID and type. Each new generation and successful import is priced separately. [Workflow and request examples](SKILL.md#import-or-reuse-a-midi-image-or-video-asset)
