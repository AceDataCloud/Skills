# Amp source and official contribution

Canonical ownership: `platforms/amp/skills/<service>-by-acedatacloud/` in AceDataCloud/Skills. Do not modify shared `skills/`, other platforms, MCP APIs or a global provider catalog for this adapter.

Each directory is independently installable. The official target `ampcode/amp-contrib` currently keeps Skills under `.agents/skills/` and already includes a sibling `mcp.json` in `ui-preview`. There is no published special contribution template/CLA file at the checked main. A public pull request is a proposal, not acceptance.

For a curated submission, copy `SKILL.md`, `mcp.json`, and `LICENSE` from each service folder to `.agents/skills/<same-name>/`. Keep those three files byte-identical to the reviewed source. Link to the English and Chinese setup guides in the contribution description. Check that the pull request is open and that the change fits its review scope before updating it.

The source `listing.json` files describe package metadata and discovery tools for our own validation. Amp uses `SKILL.md` and the sibling `mcp.json`. Each manifest scopes tool access to one service.
