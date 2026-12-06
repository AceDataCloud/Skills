import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const taskId = "11111111-1111-4111-8111-111111111111";
export const output = "https://example.test/final.png";
export const image = { buffer: Buffer.from("fixture image"), mimeType: "image/png" };

export async function loadImagePlugin(id) {
  const root = process.argv[2];
  const plugin = (await import(pathToFileURL(join(root, "index.js")))).default;
  const config = { plugins: { entries: { [id]: { config: { apiKey: "fixture-key" } } } } };
  const tools = new Map();
  const capabilities = { config };
  plugin.register({
    registerProvider(provider) { assert.equal(provider.id, id); },
    registerModelCatalogProvider() {},
    registerImageGenerationProvider(provider) { capabilities.imageProvider = provider; },
    registerVideoGenerationProvider(provider) { capabilities.videoProvider = provider; },
    registerTool(factory, { name, optional }) {
      assert.equal(optional, true);
      tools.set(name, factory({ config }));
    },
  });
  assert.equal(plugin.id, id);
  assert.equal(capabilities.imageProvider.id, id);
  capabilities.call = async (operation, args) => {
    const result = await tools.get(`ace_service_${operation}`).execute("fixture-call", args);
    return result.details;
  };
  return capabilities;
}

export function captureRequests(responses) {
  const requests = [];
  globalThis.fetch = async (url, request) => {
    const target = new URL(url);
    assert.equal(target.origin, "https://api.acedata.cloud");
    assert.equal(new Headers(request.headers).get("authorization"), "Bearer fixture-key");
    assert.equal(request.redirect, "error");
    assert.ok(responses.length, "unexpected request");
    requests.push({
      path: target.pathname,
      body: typeof request.body === "string" ? JSON.parse(request.body) : request.body,
    });
    return responses.shift();
  };
  return requests;
}

export function imageTask(finishedAt, data) {
  return { id: taskId, type: "images", finished_at: finishedAt, response: { success: true, data } };
}
