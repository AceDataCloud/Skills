# MCP Server Integration

Each AceDataCloud service has a corresponding MCP server that provides tool-use capabilities for AI agents. Skills provide **knowledge** (when to use, parameters, gotchas); MCP servers provide **tools** (executable functions).

## Choose the connection type

Use your privately saved application key for local stdio or an existing endpoint
that explicitly supports direct keys. On a new hosted endpoint that advertises
OAuth token exchange, complete browser authorization for its own resource URL.
The host handles the MCP token. Never paste it into the API key field or use it
at another service. After consent expires, reauthorize through the same host.
Account-management tools require a separate account authorization.

## Available Servers

| Skill | Package | Hosted Endpoint |
|-------|---------|-----------------|
| tripo-3d | [mcp-tripo](https://pypi.org/project/mcp-tripo/) (`uvx mcp-tripo`) | — |
| ace-music | `mcp-acemusic` (release pending) | `https://acemusic.mcp.acedata.cloud/mcp` (deployment pending) |
| suno-music | `pip install mcp-suno` | `https://suno.mcp.acedata.cloud/mcp` |
| producer-music | — | — |
| google-search | `pip install mcp-serp` | `https://serp.mcp.acedata.cloud/mcp` |
| flux-image | `pip install mcp-flux-pro` | `https://flux.mcp.acedata.cloud/mcp` |
| midjourney-image | `pip install mcp-midjourney` | `https://midjourney.mcp.acedata.cloud/mcp` |
| grok-video | `pip install mcp-grok` | `https://grok.mcp.acedata.cloud/mcp` |
| kling-video | `pip install mcp-kling` | `https://kling.mcp.acedata.cloud/mcp` |
| luma-video | `pip install mcp-luma` | `https://luma.mcp.acedata.cloud/mcp` |
| veo-video | `pip install mcp-veo` | `https://veo.mcp.acedata.cloud/mcp` |
| qwen-image | `pip install mcp-qwen-image` | `https://qwen-image.mcp.acedata.cloud/mcp` |
| seedream-image | `pip install mcp-seedream-pro` | `https://seedream.mcp.acedata.cloud/mcp` |
| seedance-video | `pip install mcp-seedance` | `https://seedance.mcp.acedata.cloud/mcp` |
| happyhorse-video | `pip install mcp-happyhorse` | `https://happyhorse.mcp.acedata.cloud/mcp` |
| maestro-video | `pip install mcp-maestro` | `https://maestro.mcp.acedata.cloud/mcp` |
| nano-banana-image | `pip install mcp-nanobanana-pro` | `https://nanobanana.mcp.acedata.cloud/mcp` |
| short-url | `pip install mcp-shorturl` | `https://shorturl.mcp.acedata.cloud/mcp` |
| wan-video | `pip install mcp-wan` | `https://wan.mcp.acedata.cloud/mcp` |
| acedatacloud | `pip install mcp-acedatacloud` | `https://mcp.acedata.cloud/mcp` |
| minimax-video | `pip install mcp-minimax` | `https://minimax.mcp.acedata.cloud/mcp` |

## Hosted MCP setup

Merge the service entry into the client's existing configuration; do not replace other services or settings. Never commit tokens. For the environment-variable examples below, set `ACEDATACLOUD_API_TOKEN` privately and start the client from that same terminal; a new terminal or desktop-launched client must also receive the variable.

### Claude Code

Merge into the project's `.mcp.json`:

```json
{
  "mcpServers": {
    "suno": {
      "type": "http",
      "url": "https://suno.mcp.acedata.cloud/mcp",
      "headers": {
        "Authorization": "Bearer ${ACEDATACLOUD_API_TOKEN}"
      }
    }
  }
}
```

Review and approve the project service when prompted. In the Claude Code session, run `/mcp` and verify both connection and loaded tools; saving configuration alone is not proof of connectivity.

### Amp

Merge into `.amp/settings.json` for the project or `~/.config/amp/settings.json` for the current user. Amp uses `amp.mcpServers`, not `mcpServers`:

```json
{
  "amp.mcpServers": {
    "suno": {
      "url": "https://suno.mcp.acedata.cloud/mcp",
      "headers": {
        "Authorization": "Bearer ${ACEDATACLOUD_API_TOKEN}"
      }
    }
  }
}
```

Run `amp mcp doctor` to check connection and tools. If the reviewed project service shows `awaiting approval`, run `amp mcp approve suno`, then check again. Replace `suno` with the configured service ID when using a different service.
