# OpenClaw service plugins

Each service has one directory under `platforms/openclaw/`. Its `service.json` points at the canonical guide in `skills/`. For Suno, edit [suno-music](../../skills/suno-music/SKILL.md) for service instructions or [suno/](suno/) for the native plugin. The published package keeps the `@acedatacloud/suno-openclaw` install ID and the `ace-suno` config key.

| Changed input | Affected packages |
|---|---|
| `skills/suno-music/**` or `platforms/openclaw/suno/**` | Suno |
| A file under `skills/_shared/` | Services that list that reference in `service.json` |
| `platforms/openclaw/runtime/**` | Services using the original Skills runtime |
| `platforms/openclaw/native-runtime/**` | Migrated services using the Provider-compatible runtime |
| Another service's guide | Its registered OpenClaw package, if present |

The 17 focus services are enabled for ClawHub. Set `publish: false` in a retired service’s `service.json` to exclude it from PR, push, dispatch and scheduled publication.

The packer stages the guide, its local files, declared shared references, native tool names, credential binding, licenses and product icon in a temporary directory. The repository holds one editable service guide. A service can have a different Skill slug, package name and OpenClaw ID.

For services migrated from ModelProviderOpenClaw, set `"runtime": "native"` in `service.json`. Keep the service's definition and request contract in its own directory. The build embeds the shared runtime, that service's contract, and a catalog containing only that service. The runtime is ported from [ModelProviderOpenClaw 7da0dd2](https://github.com/AceDataCloud/ModelProviderOpenClaw/tree/7da0dd2c2f2319923e410ad8cbd56182e9023511/src) under the existing MIT license.

Each active ClawHub listing includes a first request that can be made with a newly configured account. Maintain the small OpenClaw example and service ID in `service.json`; keep detailed product instructions in the canonical Skill. The common renderer produces the marketplace README in English and Chinese. Its Ace links use `utm_source=openclaw`.

## Build and verify locally

Run these commands from the Skills root using Python 3.11+ and Node compatible with the plugin. Suno's pinned test host is OpenClaw 2026.9.8.

```sh
python3 platforms/openclaw/packages.py plan --preview --base origin/main
python3 platforms/openclaw/packages.py build suno 2026.12.6 /tmp/openclaw-out
python3 platforms/openclaw/check_install.py /path/to/openclaw.mjs /tmp/openclaw-out/acedatacloud-suno-openclaw-2026.12.6.tgz
```

Pass `--previous /path/to/old.tgz` to exercise an upgrade. The test inspects the installed native plugin. Suno also runs its generation and same-task recovery tools with local fixtures.

## Publish and add a service

1. Add `platforms/openclaw/<service>/` with its native JS entry, manifest, npm package template and product icon. Configure `skill`, `shared` and the host's tool bindings in `service.json`. Keep platform-dependent instructions in the binding. Add a fixture under `platforms/openclaw/tests/` for any service-specific behavior.
2. Open a PR. CI discovers service directories and checks the affected packages. Merging an affected source path dispatches the Skills release workflow on `main`. A reconciliation run compares each candidate's content hash with its latest public ClawHub archive, so an unrelated service or repeated run creates no new release. Stable versions are `YYYY.M.D` using the Shanghai calendar. If the date is occupied, a changed package takes the next available calendar version.
3. At the handoff for an existing listing, remove the package from the old publisher's release and retry paths. A package manager then binds the existing ClawHub package to this repository and its top-level workflow. For Suno run `clawhub package trusted-publisher set @acedatacloud/suno-openclaw --repository AceDataCloud/Skills --workflow-filename openclaw.yml`. Use the workflow's **dry_run** input to preview submission. A first-ever listing requires ClawHub's documented initial bootstrap. [ClawHub trusted publishing](https://docs.openclaw.ai/clawhub/publishing#trusted-publishing-for-packages)
4. Each live run uploads the exact tested archive to ClawHub, waits for publication and downloads the public artifact to check its SHA-256 and Skills source revision. The verify job checks the public ClawHub artifact. Its exact tarball is also published to the individual GitHub release `openclaw-<service>-v<version>`. The `@acedatacloud/skills` npm distribution uses its own workflow.

Suno's original public release supplied its MIT-licensed native contract, runtime behavior and product PNG. The archive retains the native licenses and the Apache-2.0 license for the Skills guide. [Suno 0.1.6 source](https://github.com/AceDataCloud/OpenClawProvider/tree/b048cbf8eb0497cc29e54c253c6366aef228a8b4/service-plugins/suno) · [Runtime source](https://github.com/AceDataCloud/OpenClawProvider/tree/b048cbf8eb0497cc29e54c253c6366aef228a8b4/src/services)
