import { readPositiveIntegerParam } from "openclaw/plugin-sdk/param-readers";
import { resolveAcedataSearchApiKey } from "./acedata-search-config.js";
import { runAcedataSearch } from "./acedata-search-client.js";
import { buildAcedataSearchProviderBase } from "./acedata-search-shared.js";
const SUPPORTED_TYPES = ["search", "images", "news", "videos", "maps", "places"];
const AcedataSearchSchema = {
  type: "object",
  properties: {
    query: {
      type: "string",
      description: "Search query string.",
    },
    count: {
      type: "integer",
      description: "Number of results to return (1-100).",
      minimum: 1,
      maximum: 100,
    },
    type: {
      type: "string",
      enum: SUPPORTED_TYPES,
      description: 'Search vertical: "search" (default), "images", "news", "videos", "maps", or "places".',
    },
    country: {
      type: "string",
      description: 'Two-letter country code (e.g. "us", "cn", "jp").',
    },
    language: {
      type: "string",
      description: 'Two-letter language code (e.g. "en", "zh", "ja").',
    },
    range: {
      type: "string",
      description:
        'Recency filter using Google qdr syntax: "qdr:h" (hour), "qdr:d" (day), "qdr:w" (week), "qdr:m" (month), "qdr:y" (year).',
    },
    page: {
      type: "integer",
      description: "Page number for pagination (1-based).",
      minimum: 1,
    },
  },
  additionalProperties: false,
};
function normalizeSearchType(value) {
  if (typeof value !== "string") return undefined;
  return SUPPORTED_TYPES.includes(value) ? value : undefined;
}
export function createAcedataWebSearchProvider(resolveSharedKey, standalone) {
  return {
    ...(standalone?.provider ?? buildAcedataSearchProviderBase()),
    createTool: (ctx) => ({
      description:
        "Search the web using Ace Data Cloud's Google SERP API. Returns structured organic results plus optional knowledge graph and answer box. Supports image/news/video/maps verticals.",
      parameters: AcedataSearchSchema,
      execute: async (args, execution) => {
        const query = typeof args.query === "string" ? args.query : "";
        const count = readPositiveIntegerParam(args, "count", {
          message: "count must be an integer from 1 to 100",
          max: 100,
        });
        const page = readPositiveIntegerParam(args, "page", {
          message: "page must be a positive integer",
        });
        const credentials = standalone
          ? {
              connection: standalone.resolveConnection(ctx.config),
            }
          : {
              apiKey: resolveAcedataSearchApiKey(ctx.config) ?? (await resolveSharedKey?.(ctx.config)),
            };
        return await runAcedataSearch({
          cfg: ctx.config,
          ...credentials,
          signal: execution?.signal,
          query,
          type: normalizeSearchType(args.type) ?? "search",
          country: typeof args.country === "string" ? args.country : undefined,
          language: typeof args.language === "string" ? args.language : undefined,
          range: typeof args.range === "string" ? args.range : undefined,
          number: count,
          page,
        });
      },
    }),
  };
}
