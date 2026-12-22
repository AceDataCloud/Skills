import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const plugin = (await import(pathToFileURL(join(process.argv[2], "index.js")))).default;
const tools = new Map();
let music;
plugin.register({
  registerProvider() {},
  registerMusicGenerationProvider(provider) { music = provider; },
  registerModelCatalogProvider() {},
  registerTool(factory, { name }) {
    tools.set(name, factory({ config: { plugins: { entries: { "ace-suno": { config: { apiKey: "fixture" } } } } } }));
  },
});
assert.equal(tools.size, 19);
assert.equal(music.id, "ace-suno");
assert.ok(music.models.includes(music.defaultModel));
const id = "original-task";
const requests = [];
const responses = [
  { task_id: id },
  { id, finished_at: null, response: { data: [{ audio_url: "https://example.org/preview.mp3" }] } },
  { id, finished_at: 1780000000, response: { success: true, data: [{ audio_url: "https://example.org/final.mp3" }] } },
];
globalThis.fetch = async (url, request) => {
  assert.equal(request.headers.Authorization, "Bearer fixture");
  assert.equal(request.redirect, "error");
  if (new URL(url).pathname === "/suno/projects") {
    assert.ok(!new Headers(request.headers).has("idempotency-key"));
  }
  requests.push({ path: new URL(url).pathname, body: JSON.parse(request.body) });
  assert.ok(responses.length, "unexpected request");
  return Response.json(responses.shift());
};
const generate = tools.get("ace_service_suno_generate_audios");
const retrieve = tools.get("ace_service_suno_task_retrieve");
let result = await generate.execute("1", { prompt: "A quiet piano instrumental", instrumental: true });
assert.equal(result.details.task_id, id);
result = await retrieve.execute("2", { task_id: id });
assert.equal(result.details.status, "pending");
assert.deepEqual(result.details.media_urls, []);
result = await retrieve.execute("3", { task_id: id });
assert.deepEqual(result.details.media_urls, ["https://example.org/final.mp3"]);
assert.deepEqual(requests.map(r => r.path), ["/suno/audios", "/suno/tasks", "/suno/tasks"]);
assert.deepEqual(requests.slice(1).map(r => r.body.id), [id, id]);
assert.equal(requests[0].body.prompt, "A quiet piano instrumental");
await assert.rejects(generate.execute("4", { custom: true, instrumental: false }), /lyrics/);
assert.equal(requests.length, 3);
const projects = tools.get("ace_service_suno_projects");
assert.ok(!Object.hasOwn(projects.parameters.properties, "idempotency_key"));
responses.push({ success: true, data: { id: "project-id" } });
await projects.execute("create-project", { action: "create", title: "Fixture Project" });
assert.deepEqual(requests.at(-1), { path: "/suno/projects", body: { action: "create", title: "Fixture Project" } });
console.log("Installed Suno tools passed generate, same-task retrieval and keyless Studio write fixtures.");
