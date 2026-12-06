import { createServicePlugin } from "../runtime/service-plugins/entry.js";
import definition from "./definition.json" with { type: "json" };

export default createServicePlugin(definition);
