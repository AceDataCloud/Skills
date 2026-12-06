import definition from "./definition.json" with { type: "json" };
import { createServicePlugin } from "../runtime/service-plugins/entry.js";

export default createServicePlugin(definition);
