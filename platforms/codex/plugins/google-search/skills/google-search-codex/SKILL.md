---
name: google-search-codex
description: Search the public web with Google and control country and language for results.
---

# Google Search in Codex

Use `serp_list_countries` and `serp_list_languages` to translate the user’s location and language into supported IDs. Call `serp_google_search` for the requested public query only after the user authorizes the billable search. Preserve source URLs and clearly identify the country and language used for the results.

Use the plugin's product-specific MCP tools and the user's own scoped application key in `ACEDATACLOUD_SERP_TOKEN`. Keep the credential in the Codex process environment. [Ace service and pricing](https://platform.acedata.cloud/services/serp?utm_source=codex&utm_medium=referral&utm_campaign=evergreen) · [API skill](https://github.com/AceDataCloud/Skills/tree/main/skills/google-search)
