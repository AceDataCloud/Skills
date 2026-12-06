import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { default: plugin } = await import(pathToFileURL(resolve(process.argv[2], "index.js")));
const cfg = { plugins: { entries: { "ace-tripo": { config: { apiKey: "tripo-fixture" } } } } };
const tools = new Map();
plugin.register({
  registerTool(factory, { name, optional }) {
    assert.equal(optional, true);
    tools.set(name, factory({ config: cfg }));
  },
});
assert.equal(tools.size, 9);
const id = "40000000-0000-4000-8000-000000000001";
const model = "https://example.test/model.glb";
const tool = tools.get("ace_service_tripo_retrieve");
const requests = [];
globalThis.fetch = async (url, request) => {
  assert.equal(String(url), "https://api.acedata.cloud/tripo/tasks");
  assert.equal(new Headers(request.headers).get("authorization"), "Bearer tripo-fixture");
  requests.push(JSON.parse(request.body));
  if (requests.length === 1) return Response.json({ id, finished_at: null, response: { data: [{ model_url: model }] } });
  return Response.json({ id, finished_at: 10, response: { success: true, data: [{ model_url: model }] } });
};
const pending = await tool.execute("pending", { id });
assert.equal(pending.details.status, "pending");
assert.deepEqual(pending.details.media_urls, []);
const done = await tool.execute("done", { id });
assert.equal(done.details.task_id, id);
assert.equal(done.details.status, "succeeded");
assert.deepEqual(done.details.media_urls, [model]);
assert.deepEqual(requests, Array(2).fill({ action: "retrieve", id }));
console.log("Tripo 3D passed the pending and completed original-model task fixtures.");
