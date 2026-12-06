import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { createAcedataWebSearchProvider } from "../runtime/search/acedata-search-provider.js";
import { buildAcedataSearchProviderBase } from "../runtime/search/acedata-search-shared.js";
import { registerServiceTools } from "../runtime/services/tools.js";
import def from "./definition.json" with { type: "json" };
import { configuredServiceKey } from "../runtime/service-plugins/entry.js";

const name = `${def.label} by Ace Data Cloud`;
const credentialPath = `plugins.entries.${def.id}.config.apiKey`;

function requireScopedKey(cfg) {
  const key = configuredServiceKey(def, cfg);
  if (!key) throw new Error(`Configure ${def.envVar} or ${credentialPath}.`);
  return key;
}

export default definePluginEntry({
  id: def.id,
  name,
  description: "Structured Google web, image, news, video, maps and places search via Ace Data Cloud.",
  register(api) {
    api.registerWebSearchProvider(createAcedataWebSearchProvider(undefined, {
      provider: {
        ...buildAcedataSearchProviderBase(),
        id: def.id,
        label: name,
        envVars: [def.envVar],
        credentialPath,
        configPath: [],
        getCredentialValue: config => {
          const scoped = config?.[def.id];
          return scoped && typeof scoped === "object" && "apiKey" in scoped ? scoped.apiKey : undefined;
        },
        setCredentialValue: (config, value) => {
          config[def.id] = { apiKey: value };
        },
        getConfiguredCredentialValue: config => config?.plugins?.entries?.[def.id]?.config?.apiKey,
        setConfiguredCredentialValue: (config, value) => {
          config.plugins ??= {};
          config.plugins.entries ??= {};
          const entry = config.plugins.entries[def.id] ??= {};
          entry.config = { ...entry.config, apiKey: value };
        },
        applySelectionConfig: config => ({
          ...config,
          plugins: {
            ...config.plugins,
            entries: {
              ...config.plugins?.entries,
              [def.id]: { ...config.plugins?.entries?.[def.id], enabled: true },
            },
          },
        }),
      },
      resolveConnection: cfg => ({ apiKey: requireScopedKey(cfg), baseUrl: "https://api.acedata.cloud" }),
    }));
    registerServiceTools(api, {
      services: [def.service],
      prefix: "ace_service_",
      resolveKey: async (_service, cfg) => requireScopedKey(cfg),
    });
  },
});
