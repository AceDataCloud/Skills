import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { default: plugin } = await import(pathToFileURL(resolve(process.argv[2], "index.js")));
const cfg = { plugins: { entries: { acedatacloud: { config: { webSearch: { apiKey: "other-fixture" } } } } } };
const requests = [];
let provider;
let toolFactory;
plugin.register({
  registerWebSearchProvider(value) { provider = value; },
  registerTool(factory, { name, optional }) {
    assert.equal(name, "ace_service_serp_google");
    assert.equal(optional, true);
    toolFactory = factory;
  },
});
assert.equal(provider.id, "ace-serp");
assert.equal(provider.credentialPath, "plugins.entries.ace-serp.config.apiKey");
process.env.ACEDATA_SERP_API_KEY = "";
process.env.ACEDATA_API_KEY = "other-env-fixture";
globalThis.fetch = async (url, request) => {
  assert.equal(String(url), "https://api.acedata.cloud/serp/google");
  assert.equal(request.redirect, "error");
  requests.push({ key: new Headers(request.headers).get("authorization"), body: JSON.parse(request.body) });
  return Response.json({ organic: [{ title: "OpenClaw", link: "https://openclaw.ai/" }] });
};
const nativeSearch = provider.createTool({ config: cfg });
const optionalSearch = toolFactory({ config: cfg });
await assert.rejects(nativeSearch.execute({ query: "OpenClaw" }), /ACEDATA_SERP_API_KEY/);
await assert.rejects(optionalSearch.execute("missing", { query: "OpenClaw" }), /ACEDATA_SERP_API_KEY/);
assert.equal(requests.length, 0);
provider.setConfiguredCredentialValue(cfg, "serp-fixture");
assert.equal(provider.getConfiguredCredentialValue(cfg), "serp-fixture");
const result = await nativeSearch.execute({ query: "OpenClaw", count: 2 });
assert.deepEqual(result.organic_results.map(({ title, link }) => ({ title, link })), [
  { title: "OpenClaw", link: "https://openclaw.ai/" },
]);
assert.equal(requests[0].body.number, 2);
await optionalSearch.execute("scoped", { query: "OpenClaw", type: "images", image_size: "large" });
assert.equal(requests[1].body.image_size, "large");
process.env.ACEDATA_SERP_API_KEY = "serp-env-fixture";
await provider.createTool({ config: {} }).execute({ query: "Environment" });
assert.deepEqual(requests.map(({ key }) => key), ["Bearer serp-fixture", "Bearer serp-fixture", "Bearer serp-env-fixture"]);
console.log("Google Search passed native and optional search with scoped credentials and fixed origin.");
