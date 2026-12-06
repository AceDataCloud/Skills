import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { default: plugin } = await import(pathToFileURL(resolve(process.argv[2], "index.js")));
const cfg = { plugins: { entries: { "ace-shorturl": { config: { apiKey: "shorturl-fixture" } } } } };
let tool;
plugin.register({
  registerTool(factory, { name, optional }) {
    assert.equal(name, "ace_service_shorturl_create");
    assert.equal(optional, true);
    tool = factory({ config: cfg });
  },
});
assert.deepEqual(tool.parameters.required, ["content", "confirm"]);
const link = "https://example.test/article?q=public";
const shortened = "https://suro.id/test";
const requests = [];
globalThis.fetch = async (url, request) => {
  assert.equal(String(url), "https://api.acedata.cloud/shorturl");
  assert.equal(new Headers(request.headers).get("authorization"), "Bearer shorturl-fixture");
  assert.equal(request.redirect, "error");
  requests.push(JSON.parse(request.body));
  if (requests.length === 1) return Response.json({ success: true, data: { url: shortened, api_key: "private" } });
  return Response.json({ success: true, data: {} });
};
await assert.rejects(tool.execute("confirm", { content: link }));
await assert.rejects(tool.execute("unsafe", { content: "https://user:password@example.test", confirm: true }));
assert.equal(requests.length, 0);
const done = await tool.execute("create", { content: link, confirm: true });
assert.equal(done.details.status, "succeeded");
assert.deepEqual(done.details.data, { url: shortened });
await assert.rejects(tool.execute("unknown", { content: link, confirm: true }), /Check request history before retrying/);
assert.deepEqual(requests, Array(2).fill({ content: link }));
console.log("Short URL passed confirmation, sanitization and uncertain-write fixtures.");
