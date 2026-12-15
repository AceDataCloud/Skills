import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { default: plugin } = await import(pathToFileURL(resolve(process.argv[2], "index.js")));
const cfg = { plugins: { entries: { "ace-acemusic": { config: { apiKey: "music-fixture" } } } } };
const tools = new Map();
let music;
plugin.register({
  registerProvider() {},
  registerModelCatalogProvider() {},
  registerMusicGenerationProvider(provider) { music = provider; },
  registerTool(factory, { name }) { tools.set(name, factory({ config: cfg })); },
});
assert.equal(music.id, "ace-acemusic");
assert.equal(music.capabilities.generate.supportsLyrics, false);
assert.equal(music.capabilities.generate.supportsInstrumental, false);

const id = "original-music-task";
const delivered = "https://example.test/complete.mp3";
const requests = [];
const responses = [
  { task_id: id, success: false, state: "submitting" },
  { id, state: "storing", response: { success: false, data: [{ audio_url: "https://example.test/preview.mp3" }] } },
  { id, state: "submission_unknown", response: { success: false } },
  { id, state: "partial_failed", response: { success: false, data: [
    { id: "ok", state: "succeeded", audio_url: delivered, image_url: "https://example.test/cover.png" },
    { id: "failed", state: "failed", audio_url: "https://example.test/failed.mp3" },
  ] } },
  { task_id: "original-custom-task", state: "accepted" },
];
globalThis.fetch = async (url, request) => {
  assert.equal(new URL(url).origin, "https://api.acedata.cloud");
  assert.equal(new Headers(request.headers).get("authorization"), "Bearer music-fixture");
  requests.push({ path: new URL(url).pathname, body: JSON.parse(request.body) });
  assert.ok(responses.length, "unexpected request");
  return Response.json(responses.shift());
};
await assert.rejects(music.generateMusic({ cfg, model: music.defaultModel, prompt: "folk", lyrics: "A verse" }), /title, lyric and style/);
assert.equal(requests.length, 0);
const generate = tools.get("ace_service_acemusic_generate_music");
const retrieve = tools.get("ace_service_acemusic_task_retrieve");
const start = await generate.execute("generate", { prompt: "folk" });
assert.equal(start.details.task_id, id);
assert.equal(start.details.status, "pending");
for (const phase of ["storing", "submission_unknown"]) {
  const pending = await retrieve.execute(phase, { task_id: start.details.task_id, wait_seconds: 0 });
  assert.equal(pending.details.status, "pending");
  assert.deepEqual(pending.details.media_urls, []);
}
const done = await retrieve.execute("partial", { task_id: start.details.task_id, wait_seconds: 0 });
assert.equal(done.details.task_id, id);
assert.equal(done.details.status, "partial");
assert.deepEqual(done.details.media_urls, [delivered]);
assert.deepEqual(requests.map(({ path }) => path), ["/acemusic/audios", "/acemusic/tasks", "/acemusic/tasks", "/acemusic/tasks"]);
assert.equal(requests[0].body.prompt, "folk");
assert.equal(requests[0].body.async, true);
assert.deepEqual(requests.slice(1).map(({ body }) => body), Array(3).fill({ action: "retrieve", id }));
const custom = tools.get("ace_service_acemusic_generate_custom_music");
const supplied = { title: "The Road Home", lyric: "[Verse]\nThe lights are calling", style: "Acoustic folk", style_influence: 47 };
const customResult = await custom.execute("custom", supplied);
assert.equal(customResult.details.task_id, "original-custom-task");
assert.deepEqual(requests[4], { path: "/acemusic/audios", body: {
  ...supplied, model: "acemusic-v1.1", action: "generate", custom: true, async: true,
} });
await assert.rejects(custom.execute("v1-style", { ...supplied, model: "acemusic-v1" }), /Invalid/);
const mashup = tools.get("ace_service_acemusic_mashup_audio");
const mashupInput = { mashup_audio_ids: ["track-a", "track-b", "track-c"], lyric: supplied.lyric, style: supplied.style, style_influence: 65 };
responses.push({ task_id: "mashup-task", state: "accepted" });
await mashup.execute("mashup", mashupInput);
assert.deepEqual(requests.at(-1), { path: "/acemusic/audios", body: {
  ...mashupInput, model: "acemusic-v1.1", action: "mashup", async: true,
} });
await assert.rejects(mashup.execute("duplicate", { ...mashupInput, mashup_audio_ids: ["track-a", "track-a", "track-c"] }), /Invalid/);
assert.equal(requests.length, 6);
const uploadAsset = tools.get("ace_service_acemusic_upload_asset");
const image = { type: "image", url: "https://example.test/lanterns.png" };
const assetId = "ba947142-0f1d-4a5a-8c2c-964ab0988591";
responses.push({ task_id: "image-import" }, {
  id: "image-import", finished_at: 1797256299,
  response: { success: true, data: { id: assetId, type: "image", status: "available" } },
}, { task_id: "image-song" });
const upload = await uploadAsset.execute("import", image);
assert.equal(upload.details.task_id, "image-import");
await retrieve.execute("import-result", { task_id: upload.details.task_id, wait_seconds: 0 });
const idea = { prompt: "A song about paper lanterns", asset_id: assetId, asset_type: "image" };
await generate.execute("generate-from-image", idea);
assert.deepEqual(requests.slice(6), [
  { path: "/acemusic/assets", body: { ...image, action: "upload", async: true } },
  { path: "/acemusic/tasks", body: { action: "retrieve", id: "image-import" } },
  { path: "/acemusic/audios", body: { ...idea, model: "acemusic-v1.1", action: "generate", custom: false, async: true } },
]);
console.log("ACE Music passed native validation, task recovery, custom lyrics, three-track mashup and image asset fixtures.");
