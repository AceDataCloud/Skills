import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import {
  createProviderApiKeyAuthMethod,
  isProviderApiKeyConfigured,
} from "openclaw/plugin-sdk/provider-auth";
import { normalizeResolvedSecretInputString } from "openclaw/plugin-sdk/secret-input";
import { fetchWithSsrFGuard } from "openclaw/plugin-sdk/ssrf-runtime";
import { ServiceClient, readLimited } from "../runtime/client.js";
import { toolSchema } from "../runtime/tool-schema.js";
import service from "./contract.json" with { type: "json" };
import manifest from "./openclaw.plugin.json" with { type: "json" };
import { validateInput } from "./parameters.js";

const id = manifest.id;
const [envVar] = manifest.setup.providers[0].envVars;
const choice = manifest.providerAuthChoices[0];
const endpoint = service.endpoints.suno_generate_audios;
const models = endpoint.properties.model.enum;
const capabilities = {
  generate: { maxTracks: 2, supportsLyrics: true, supportsInstrumental: true },
  edit: { enabled: false },
};

function configuredKey(cfg) {
  const value = cfg?.plugins?.entries?.[id]?.config?.apiKey;
  if (value === undefined) return process.env[envVar]?.trim();
  const key = normalizeResolvedSecretInputString({ value, path: `plugins.entries.${id}.config.apiKey` });
  if (!key?.trim()) throw new Error("The Suno API key is unresolved or empty.");
  return key;
}

async function downloadTrack(url) {
  const { response, release } = await fetchWithSsrFGuard({
    url,
    requireHttps: true,
    maxRedirects: 3,
    timeoutMs: 60_000,
    auditContext: "acedatacloud-audio-result",
  });
  try {
    if (!response.ok) throw new Error(`Audio download HTTP ${response.status}.`);
    const mimeType = response.headers.get("content-type")?.split(";")[0] ?? "";
    const buffer = await readLimited(response, 100 * 1024 * 1024);
    if (!mimeType.startsWith("audio/") || !buffer.length) throw new Error("Empty or invalid audio.");
    return { buffer, mimeType };
  } finally {
    await release();
  }
}

export default definePluginEntry({
  id,
  name: manifest.name,
  description: manifest.description,
  register(api) {
    async function client(cfg) {
      const key =
        configuredKey(cfg) ||
        (await api.runtime.modelAuth.resolveApiKeyForProvider({ provider: id, cfg })).apiKey;
      if (!key) throw new Error("Configure an Ace Data Cloud application key with Suno access.");
      return new ServiceClient(key, validateInput);
    }

    api.registerProvider({
      id,
      label: manifest.name,
      envVars: [envVar],
      docsPath: "https://clawhub.ai/acedatacloud/plugins/suno-openclaw",
      auth: [
        createProviderApiKeyAuthMethod({
          providerId: id,
          methodId: choice.method,
          label: "Suno Ace Data Cloud API key",
          hint: "Get an application key with Suno access at platform.acedata.cloud",
          promptMessage: "Enter your Ace Data Cloud API key for Suno",
          expectedProviders: [id],
          optionKey: choice.optionKey,
          flagName: choice.cliFlag,
          envVar,
          applyConfig(cfg) {
            const defaults = cfg.agents?.defaults;
            if (defaults?.mediaModels?.music) return cfg;
            return {
              ...cfg,
              agents: {
                ...cfg.agents,
                defaults: {
                  ...defaults,
                  mediaModels: {
                    ...defaults?.mediaModels,
                    music: { primary: `${id}/${endpoint.defaults.model}` },
                  },
                },
              },
            };
          },
          wizard: {
            choiceId: choice.choiceId,
            choiceLabel: choice.choiceLabel,
            groupId: id,
            groupLabel: choice.groupLabel,
            groupHint: choice.groupHint,
            onboardingScopes: choice.onboardingScopes,
          },
        }),
      ],
    });
    api.registerMusicGenerationProvider({
      id,
      label: manifest.name,
      models,
      defaultModel: endpoint.defaults.model,
      capabilities,
      isConfigured: ({ cfg, agentDir }) =>
        Boolean(configuredKey(cfg)) || isProviderApiKeyConfigured({ provider: id, agentDir }),
      async generateMusic(req) {
        if (!models.includes(req.model)) throw new Error(`Unsupported Suno model: ${req.model}`);
        const params = {
          model: req.model,
          prompt: req.prompt,
          ...(req.lyrics ? { custom: true, lyric: req.lyrics } : {}),
          ...(req.instrumental !== undefined ? { instrumental: req.instrumental } : {}),
        };
        const result = await (
          await client(req.cfg)
        ).complete(service, "suno_generate_audios", params, req.timeoutMs ?? 900_000);
        const urls = result.media_urls.filter((url) => /\.(mp3|wav|ogg|flac|m4a)(\?|$)/i.test(url));
        if (!urls.length) throw new Error(`No audio tracks in completed task ${result.task_id}.`);
        let tracks;
        try {
          tracks = await Promise.all(urls.map(downloadTrack));
        } catch {
          throw new Error(
            `Music task ${result.task_id || result.trace_id} completed but audio delivery failed. Retrieve the same task.`,
          );
        }
        return { tracks, model: req.model, metadata: { taskId: result.task_id, traceId: result.trace_id } };
      },
    });
    api.registerModelCatalogProvider({
      provider: id,
      kinds: ["music_generation"],
      staticCatalog: () =>
        models.map((model) => ({
          kind: "music_generation",
          provider: id,
          model,
          label: `Suno / ${model}`,
          source: "static",
          capabilities,
          authEnvVars: [envVar],
        })),
    });

    for (const [operation, contract] of Object.entries(service.endpoints)) {
      const name = `ace_service_${operation}`;
      api.registerTool(
        (ctx) => ({
          name,
          label: contract.tool.label,
          description: `${contract.tool.description} Billable operations use Ace Data Cloud credits. Query the original ID when pending.`,
          parameters: toolSchema(contract),
          async execute(_callId, args, signal) {
            const cfg = ctx.getRuntimeConfig?.() ?? ctx.runtimeConfig ?? ctx.config;
            const result = await (await client(cfg)).invoke(service, operation, args, signal);
            return { content: [{ type: "text", text: JSON.stringify(result) }], details: result };
          },
        }),
        { name, optional: true },
      );
    }
  },
});
