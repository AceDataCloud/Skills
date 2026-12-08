# Grok Build plugins

Import `https://github.com/AceDataCloud/Skills` in **Dashboard → Plugins & MCPs → Team marketplaces → New marketplace → Import from a repository**. Grok Build discovers the individual packages through the [marketplace manifest](../../.cursor-plugin/marketplace.json). Enable auto refresh in the team marketplace to pick up changes from GitHub.

For a local installation, download the versioned ZIP linked in the plugin's README. Extract its single folder under `~/.cursor/plugins/local/`, enable local plugin imports and reload Grok Build. Configure the Ace service key in the plugin settings. Each plugin connects to one hosted MCP server. Its short `SKILL.md` describes how to use the tools exposed by that server and links to the canonical service guide under `skills/`.

## Maintenance

Edit the plugin in this directory and bump the version in its `.cursor-plugin/plugin.json` when changing files included in its ZIP. Update the ZIP link in both installation guides. Run `python3 platforms/grok-build/packages.py /tmp/grok-build-packages` to build locally. CI checks the catalog, package layout, MCP binding and canonical Skill link. After merge, the release workflow publishes each new version under `grok-build-<plugin-name>-v<version>` and verifies existing release assets.

For the public marketplace, update the publisher's existing submission with the same plugin directory. Public approval and the author ZIP have independent release schedules. [Grok Build plugin documentation](https://docs.grok.com/build/agents-window/plugins) · [Public marketplace submission](https://cursor.com/marketplace/publish)
