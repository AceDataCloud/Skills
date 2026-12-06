import {
  resolveAcedataSearchApiKey,
  resolveAcedataSearchBaseUrl,
  resolveAcedataSearchTimeoutSeconds,
} from "./acedata-search-config.js";
import { cleanResult, readLimited } from "../services/client.js";
const SEARCH_PATH = "/serp/google";
function buildSearchUrl(baseUrl) {
  const url = new URL(`${baseUrl.replace(/\/$/, "")}${SEARCH_PATH}`);
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("Search base URL must use HTTPS without embedded credentials.");
  return url.toString();
}
function asString(value) {
  return typeof value === "string" && value.trim() ? value : undefined;
}
function asNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
function normalizeOrganicResults(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item;
    out.push({
      title: asString(row.title),
      link: asString(row.link) ?? asString(row.url),
      snippet: asString(row.snippet) ?? asString(row.description),
      position: asNumber(row.position),
      date: asString(row.date),
      source: asString(row.source),
      thumbnail: asString(row.thumbnail),
    });
  }
  return out;
}
export async function runAcedataSearch(args) {
  const { cfg, query, type = "search" } = args;
  if (!query.trim()) {
    throw new Error("Ace Data Cloud search query is required");
  }
  const apiKey = args.connection?.apiKey ?? resolveAcedataSearchApiKey(cfg) ?? args.apiKey;
  if (!apiKey) {
    throw new Error(
      "Ace Data Cloud API key not configured. Set ACEDATA_API_KEY env var or configure plugins.entries.acedatacloud.config.webSearch.apiKey.",
    );
  }
  const baseUrl = args.connection?.baseUrl ?? resolveAcedataSearchBaseUrl(cfg);
  const timeoutSeconds = resolveAcedataSearchTimeoutSeconds(args.timeoutSeconds);
  const body = {
    query,
    type,
  };
  if (args.country) body.country = args.country;
  if (args.language) body.language = args.language;
  if (args.range) body.range = args.range;
  if (typeof args.number === "number" && args.number > 0) body.number = args.number;
  if (typeof args.page === "number" && args.page > 0) body.page = args.page;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutSeconds * 1000);
  let response;
  try {
    response = await fetch(buildSearchUrl(baseUrl), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      redirect: "error",
      signal: args.signal ? AbortSignal.any([args.signal, controller.signal]) : controller.signal,
    });
  } catch (cause) {
    clearTimeout(timer);
    if (cause?.name === "AbortError") {
      throw new Error(`Ace Data Cloud search timed out after ${timeoutSeconds}s`);
    }
    args.signal?.throwIfAborted();
    throw new Error("Ace Data Cloud search request failed.");
  }
  if (!response.ok) {
    clearTimeout(timer);
    await response.body?.cancel();
    throw new Error(`Ace Data Cloud search API returned HTTP ${response.status}`);
  }
  let payload;
  try {
    payload = cleanResult(JSON.parse((await readLimited(response, 8 * 1024 * 1024)).toString("utf8")));
  } catch {
    throw new Error("Ace Data Cloud search returned malformed or oversized JSON");
  } finally {
    clearTimeout(timer);
  }
  const root = payload && typeof payload === "object" ? payload : {};
  const data = (root.data && typeof root.data === "object" ? root.data : root) ?? {};
  const organic = normalizeOrganicResults(
    data.organic ??
      data.organic_results ??
      data.results ??
      data.items ??
      data.images ??
      data.news ??
      data.videos ??
      data.places,
  );
  const result = {
    type,
    query,
    organic_results: organic,
  };
  if (data.knowledge_graph && typeof data.knowledge_graph === "object") {
    result.knowledge_graph = data.knowledge_graph;
  }
  if (data.answer_box && typeof data.answer_box === "object") {
    result.answer_box = data.answer_box;
  }
  if (Array.isArray(data.related_searches)) {
    result.related_searches = data.related_searches
      .map((item) => ({
        query: asString(item?.query),
      }))
      .filter((item) => Boolean(item.query));
  }
  if (typeof data.total === "number") {
    result.total = data.total;
  }
  return result;
}
