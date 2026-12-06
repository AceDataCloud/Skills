import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { registerServiceTools } from "../runtime/services/tools.js";
import def from "./definition.json" with { type: "json" };
import { configuredServiceKey } from "../runtime/service-plugins/entry.js";


export default definePluginEntry({
  id: def.id,
  name: `${def.label} by Ace Data Cloud`,
  description: "Tripo 3D model creation, processing, animation and task retrieval via Ace Data Cloud.",
  register(api) {
    registerServiceTools(api, {
      services: [def.service],
      prefix: "ace_service_",
      resolveKey: async (_service, cfg) => {
        const key = configuredServiceKey(def, cfg);
        if (!key) throw new Error(`Configure ${def.envVar} or plugins.entries.${def.id}.config.apiKey.`);
        return key;
      },
    });
  },
});
