import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { default: plugin } = await import(pathToFileURL(resolve(process.argv[2], "index.js")));
const cfg = { plugins: { entries: { "ace-fish-audio": { config: { apiKey: "fish-fixture" } } } } };
const tools = new Map();
let speech;
plugin.register({
  registerProvider() {},
  registerModelCatalogProvider() {},
  registerSpeechProvider(provider) { speech = provider; },
  registerTool(factory, { name }) { tools.set(name, factory({ config: cfg })); },
});
assert.equal(speech.id, "ace-fish-audio");
assert.deepEqual(speech.models, ["s1", "s2-pro", "s2.1-pro"]);
const settings = speech.resolveConfig({ rawConfig: { providers: {
  "acedatacloud-fish-audio": { model: "s1", speakerVoiceId: "collection-voice" },
  "ace-fish-audio": { model: "s2.1-pro", speakerVoiceId: "saved-voice" },
} } });
assert.equal(settings.model, "s2.1-pro");
assert.equal(settings.speakerVoiceId, "saved-voice");

const nativeId = "original-native-fish";
const toolId = "original-tool-fish";
const delivered = "https://example.test/complete.mp3";
const requests = [];
const responses = [
  Response.json({ task_id: nativeId }),
  Response.json({}, { status: 429 }),
  Response.json({ task_id: toolId }),
  Response.json({ id: toolId, finished_at: null, response: { success: false } }),
  Response.json({ id: toolId, finished_at: "now", response: { success: true, data: [{ audio_url: delivered }] } }),
];
globalThis.fetch = async (url, request) => {
  const headers = new Headers(request.headers);
  assert.equal(new URL(url).origin, "https://api.acedata.cloud");
  assert.equal(headers.get("authorization"), "Bearer fish-fixture");
  assert.equal(request.redirect, "error");
  requests.push({ path: new URL(url).pathname, body: JSON.parse(request.body), model: headers.get("model") });
  assert.ok(responses.length, "unexpected request");
  return responses.shift();
};
await assert.rejects(speech.synthesize({
  cfg, text: "fixture", providerConfig: settings, providerOverrides: { voice: "one-off-voice" }, timeoutMs: 6000,
}), /original-native-fish.*HTTP 429.*Retrieve this task/);

const generate = tools.get("ace_service_fish_generate_audio");
const retrieve = tools.get("ace_service_fish_task_retrieve");
const start = await generate.execute("generate", { text: "fixture", model: "s1", reference_id: "saved-voice" });
assert.equal(start.details.task_id, toolId);
assert.equal(start.details.status, "pending");
const pending = await retrieve.execute("pending", { task_id: start.details.task_id, wait_seconds: 0 });
assert.equal(pending.details.status, "pending");
const done = await retrieve.execute("done", { task_id: start.details.task_id, wait_seconds: 0 });
assert.equal(done.details.task_id, toolId);
assert.equal(done.details.status, "succeeded");
assert.deepEqual(done.details.media_urls, [delivered]);
assert.deepEqual(requests.map(({ path }) => path), ["/fish/tts", "/fish/tasks", "/fish/tts", "/fish/tasks", "/fish/tasks"]);
assert.equal(requests[0].body.reference_id, "one-off-voice");
assert.equal(requests[0].model, "s2.1-pro");
assert.ok(!Object.hasOwn(requests[0].body, "model"));
assert.equal(requests[2].model, "s1");
assert.deepEqual(requests[1].body, { action: "retrieve", id: nativeId });
assert.deepEqual(requests[3].body, { action: "retrieve", id: toolId });
assert.deepEqual(requests[4].body, requests[3].body);
await assert.rejects(generate.execute("invalid", {
  text: "fixture", reference_id: "voice", references: [{ audio: "https://example.test/reference.mp3", text: "words" }],
}), /either reference_id/);
console.log("Fish Audio passed scoped TTS settings, async recovery and input-validation fixtures.");
