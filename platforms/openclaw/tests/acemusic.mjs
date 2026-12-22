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
const pending = await retrieve.execute("storing", { task_id: start.details.task_id, wait_seconds: 0 });
assert.equal(pending.details.status, "pending");
assert.deepEqual(pending.details.media_urls, []);
const done = await retrieve.execute("partial", { task_id: start.details.task_id, wait_seconds: 0 });
assert.equal(done.details.task_id, id);
assert.equal(done.details.status, "partial");
assert.deepEqual(done.details.media_urls, [delivered]);
assert.deepEqual(requests.map(({ path }) => path), ["/acemusic/audios", "/acemusic/tasks", "/acemusic/tasks"]);
assert.equal(requests[0].body.prompt, "folk");
assert.equal(requests[0].body.async, true);
assert.deepEqual(requests.slice(1).map(({ body }) => body), Array(2).fill({ action: "retrieve", id }));
const custom = tools.get("ace_service_acemusic_generate_custom_music");
const supplied = { title: "The Road Home", lyric: "[Verse]\nThe lights are calling", style: "Acoustic folk", style_influence: 47 };
const customResult = await custom.execute("custom", supplied);
assert.equal(customResult.details.task_id, "original-custom-task");
assert.deepEqual(requests.at(-1), { path: "/acemusic/audios", body: {
  ...supplied, model: "acemusic-v1.1", action: "generate", custom: true, async: true,
} });
const tooLong = "🎵".repeat(1001);
await assert.rejects(custom.execute("long-style", { ...supplied, style: tooLong }), /Invalid.*style/);
await assert.rejects(tools.get("ace_service_acemusic_cover_audio").execute("long-cover-style", {
  audio_id: "track-a", lyric: supplied.lyric, style: tooLong,
}), /Invalid.*style/);
await assert.rejects(custom.execute("v1-style", { ...supplied, model: "acemusic-v1" }), /Invalid/);
const mashup = tools.get("ace_service_acemusic_mashup_audio");
const mashupInput = { mashup_audio_ids: ["track-a", "track-b", "track-c"], lyric: supplied.lyric, style: supplied.style, style_influence: 65 };
responses.push({ task_id: "mashup-task", state: "accepted" });
await mashup.execute("mashup", mashupInput);
assert.deepEqual(requests.at(-1), { path: "/acemusic/audios", body: {
  ...mashupInput, model: "acemusic-v1.1", action: "mashup", async: true,
} });
await assert.rejects(mashup.execute("duplicate", { ...mashupInput, mashup_audio_ids: ["track-a", "track-a", "track-c"] }), /Invalid/);
assert.equal(requests.length, 5);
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
assert.deepEqual(requests.slice(5), [
  { path: "/acemusic/assets", body: { ...image, action: "upload", async: true } },
  { path: "/acemusic/tasks", body: { action: "retrieve", id: "image-import" } },
  { path: "/acemusic/audios", body: { ...idea, model: "acemusic-v1.1", action: "generate", custom: false, async: true } },
]);
const boundaryStyle = `  ${"\u{1F3B5}".repeat(1000)}  `;
responses.push({ task_id: "boundary-style-task" });
await custom.execute("style-at-limit", { ...supplied, style: boundaryStyle });
assert.equal(requests.at(-1).body.style.trim(), boundaryStyle.trim());
await assert.rejects(mashup.execute("long-mashup-style", { ...mashupInput, style: tooLong }), /Invalid.*style/);

const unknownId = "uncertain-task";
const traceId = "uncertain-trace";
const error = { code: "submission_unknown", message: "Untrusted upstream details" };
responses.push(
  { id: unknownId, trace_id: traceId, state: "submission_unknown", response: { error } },
  { task_id: unknownId, trace_id: traceId, status: "submission_unknown", error },
  { items: [{ id: unknownId, trace_id: traceId, state: "submission_unknown", response: { error } }] },
);
const beforeUnknown = requests.length;
const unknown = await retrieve.execute("unknown", { task_id: unknownId, wait_seconds: 1 });
assert.equal(unknown.details.status, "submission_unknown");
assert.equal(unknown.details.success, false);
assert.equal(unknown.details.task_id, unknownId);
assert.equal(unknown.details.trace_id, traceId);
assert.equal(unknown.details.result.error.code, error.code);
assert.ok(!JSON.stringify(unknown).includes(error.message));
assert.deepEqual(unknown.details.media_urls, []);
await assert.rejects(music.generateMusic({ cfg, model: music.defaultModel, prompt: "folk" }), /submission_unknown.*uncertain-task.*uncertain-trace.*do not resubmit/);
const batch = await tools.get("ace_service_acemusic_task_batch").execute("batch", { ids: [unknownId] });
assert.equal(batch.details.status, "submission_unknown");
assert.deepEqual(requests.slice(beforeUnknown).map(({ path }) => path), ["/acemusic/tasks", "/acemusic/audios", "/acemusic/tasks"]);
assert.equal(responses.length, 0);
console.log("ACE Music passed style validation, task recovery, uncertainty handling, three-track mashup and image asset fixtures.");
