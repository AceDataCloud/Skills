# Google Search for Codex

![Google Search product artwork](assets/icon.png)

Search the public web with Google and control country and language for results.

Install `google-search@acedatacloud-codex-services` from the [author catalog](https://github.com/AceDataCloud/Skills/tree/main/platforms/codex). Provide a key for this service through `ACEDATACLOUD_SERP_TOKEN` in the environment that starts Codex. Use your own application key and check service access, the allowed API routes and available balance. Start a new Codex session after installation and ask *List the supported Google Search countries.*

Use `serp_list_countries` and `serp_list_languages` to translate the user’s location and language into supported IDs. Call `serp_google_search` for the requested public query only after the user authorizes the billable search. Preserve source URLs and clearly identify the country and language used for the results.

This author candidate bundles its own skill, product artwork, hosted MCP configuration and tool allowlist. [Ace service and pricing](https://platform.acedata.cloud/services/serp?utm_source=codex&utm_medium=referral&utm_campaign=evergreen)
