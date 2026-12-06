import { normalizeResolvedSecretInputString, normalizeSecretInput } from "openclaw/plugin-sdk/secret-input";
import { normalizeOptionalString } from "openclaw/plugin-sdk/string-coerce-runtime";
export const ACEDATA_SEARCH_DEFAULT_TIMEOUT_SECONDS = 30;
export function resolveAcedataSearchConfig(cfg) {
  const pluginConfig = cfg?.plugins?.entries?.acedatacloud?.config;
  const ws = pluginConfig?.webSearch;
  if (ws && typeof ws === "object" && !Array.isArray(ws)) {
    return ws;
  }
  return undefined;
}
function normalizeConfiguredSecret(value, path) {
  return normalizeSecretInput(
    normalizeResolvedSecretInputString({
      value,
      path,
    }),
  );
}
export function resolveAcedataSearchApiKey(cfg) {
  const search = resolveAcedataSearchConfig(cfg);
  const fromSearch = normalizeConfiguredSecret(
    search?.apiKey,
    "plugins.entries.acedatacloud.config.webSearch.apiKey",
  );
  if (fromSearch) return fromSearch;
  const fromChat = normalizeConfiguredSecret(
    cfg?.plugins?.entries?.acedatacloud?.config?.providerCredentials?.acedatacloud?.apiKey,
    "plugins.entries.acedatacloud.config.providerCredentials.acedatacloud.apiKey",
  );
  if (fromChat) return fromChat;
  return (
    normalizeSecretInput(process.env.ACEDATA_API_KEY) ||
    normalizeSecretInput(process.env.ACEDATACLOUD_API_KEY) ||
    undefined
  );
}
export function resolveAcedataSearchBaseUrl(cfg) {
  const search = resolveAcedataSearchConfig(cfg);
  const configured =
    (normalizeOptionalString(search?.baseUrl) ?? "") ||
    normalizeSecretInput(process.env.ACEDATA_BASE_URL) ||
    "";
  if (!configured) {
    return "https://api.acedata.cloud";
  }
  return configured.replace(/\/$/, "");
}
export function resolveAcedataSearchTimeoutSeconds(override) {
  return typeof override === "number" && Number.isFinite(override) && override > 0
    ? Math.max(1, Math.floor(override))
    : ACEDATA_SEARCH_DEFAULT_TIMEOUT_SECONDS;
}
