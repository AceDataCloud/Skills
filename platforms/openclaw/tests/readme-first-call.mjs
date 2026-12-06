import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2];
const doc = await readFile(join(root, "README.md"), "utf8");
const text = doc.split("## First request\n")[1];
const toolName = text.match(/ask the agent to call `([a-z0-9_]+)`/)[1];
const args = JSON.parse(text.match(/```json\n([\s\S]*?)\n```/)[1]);
const key = "quickstart-fixture-key";
const manifest = JSON.parse(await readFile(join(root, "openclaw.plugin.json"), "utf8"));
const config = { plugins: { entries: { [manifest.id]: { config: { apiKey: key } } } } };
const tools = new Map();
const api = new Proxy({
  registerTool(factory, options) { tools.set(options.name, factory({ config })); },
  runtime: { modelAuth: { resolveApiKeyForProvider() { throw new Error("Scoped key was not used"); } } },
}, { get: (obj, field) => obj[field] ?? (() => {}) });
const plugin = (await import(pathToFileURL(join(root, "index.js")))).default;
plugin.register(api);
const tool = tools.get(toolName);
assert.ok(tool, `Unregistered README tool ${toolName}`);
for (const name of Object.keys(args)) assert.ok(Object.hasOwn(tool.parameters.properties, name), name);
for (const name of tool.parameters.required ?? []) assert.ok(Object.hasOwn(args, name), name);
let requests = 0;
globalThis.fetch = async (url, init) => {
  requests++;
  assert.equal(new URL(url).origin, "https://api.acedata.cloud");
  assert.equal(new Headers(init.headers).get("authorization"), "Bearer " + key);
  return manifest.id === "ace-serp"
    ? Response.json({ organic: [{ title: "OpenClaw", link: "https://openclaw.ai/" }] })
    : Response.json({ task_id: "quickstart-fixture-task" });
};
const result = await tool.execute("readme-check", args);
assert.equal(requests, 1);
if (manifest.id === "ace-serp") assert.ok(JSON.stringify(result).includes("https://openclaw.ai/"));
else assert.equal(result.details.task_id, "quickstart-fixture-task");
console.log(`README first call verified for ${manifest.id}.`);
