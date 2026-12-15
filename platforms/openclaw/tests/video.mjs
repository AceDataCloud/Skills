import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2];
const plugin = (await import(pathToFileURL(join(root, "index.js")))).default;
const definition = JSON.parse(await readFile(join(root, "definition.json"), "utf8"));
const { service, id, envVar, action } = definition;
const prompt = "A paper boat floats in a quiet stream";
const imageUrl = "https://example.org/first.png";
const image = { url: imageUrl, mimeType: "image/png" };
const videoUrl = "https://example.org/final.mp4";
const imageContent = [
  { type: "text", text: prompt },
  { type: "image_url", role: "first_frame", image_url: { url: imageUrl } },
];
const cases = {
  happyhorse: {
    model: "happyhorse-1.1-i2v",
    body: { action: "image_to_video", image_url: imageUrl },
  },
  seedance: {
    model: "doubao-seedance-2-0-mini-260615",
    body: { content: imageContent },
  },
  wan: {
    model: "wan3.0-video",
    body: { action: "image2video", media: [{ type: "reference_image", url: imageUrl }] },
  },
  kling: {
    model: "kling-v3-turbo",
    body: { action: "image2video", start_image_url: imageUrl },
  },
  minimax: {
    model: "MiniMax-H3",
    body: { content: imageContent, resolution: "768P", duration: 4 },
  },
  veo: {
    model: "veo31-fast-ingredients",
    body: { action: "ingredients2video", image_urls: [imageUrl] },
  },
  grok: {
    model: "grok-imagine-video:reverse",
    body: { image_url: imageUrl },
  },
};
const mediaCase = cases[service];
assert.ok(mediaCase);

const key = "fixture-video-key";
const cfg = { plugins: { entries: { [id]: { config: { apiKey: key } } } } };
const tools = new Map();
let auth;
let video;
let catalog;
plugin.register({
  registerProvider(provider) { auth = provider; },
  registerVideoGenerationProvider(provider) { video = provider; },
  registerModelCatalogProvider(provider) { catalog = provider; },
  registerTool(factory, { name, optional }) {
    assert.equal(optional, true);
    tools.set(name, factory({ config: cfg }));
  },
  runtime: { modelAuth: { resolveApiKeyForProvider() { assert.fail("Expected the service-scoped credential"); } } },
});
assert.equal(auth.id, id);
assert.deepEqual(auth.envVars, [envVar]);
assert.equal(video.id, id);
assert.ok(video.isConfigured({ cfg }));
assert.ok(video.models.includes(video.defaultModel));
assert.deepEqual(catalog.kinds, ["video_generation"]);
assert.deepEqual(catalog.staticCatalog().map(({ model }) => model), video.models);

const taskId = "original-task";
const taskPath = `/${service}/tasks`;
const videoPath = `/${service}/videos`;
const final = {
  id: taskId,
  finished_at: 1780000000,
  response: { success: true, data: [{ video_url: videoUrl }] },
};
const requests = [];
const replies = [];
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, request) => {
  requests.push({
    url: new URL(url),
    method: request.method,
    authorization: new Headers(request.headers).get("authorization"),
    redirect: request.redirect,
    body: JSON.parse(request.body),
  });
  return Response.json(replies.shift());
};
const call = (name, args) => tools.get(`ace_service_${name}`).execute("fixture", args);

try {
  // Native OpenClaw video adapter maps references, submits once and polls the original task.
  replies.push({ task_id: taskId }, final);
  const native = await video.generateVideo({
    provider: id,
    model: mediaCase.model,
    prompt,
    inputImages: [image],
    cfg,
    timeoutMs: 15000,
  });
  assert.deepEqual(native.videos, [{ url: videoUrl, mimeType: "video/mp4" }]);
  assert.equal(native.metadata.taskId, taskId);
  assert.equal(requests[0].body.model, mediaCase.model);
  assert.equal(requests[0].body.async, true);
  for (const [field, value] of Object.entries(mediaCase.body)) {
    assert.deepEqual(requests[0].body[field], value, field);
  }
  assert.deepEqual(requests.slice(0, 2).map(({ url }) => url.pathname), [videoPath, taskPath]);
  assert.deepEqual(requests[1].body, { action: "retrieve", id: taskId });

  // The optional tools surface the same task ID across pending, completed and batch reads.
  replies.push({ task_id: taskId }, { ...final, finished_at: null }, final, [final], { ...final, id: "different-task" });
  const args = service === "seedance" || service === "minimax" ? { content: [{ type: "text", text: prompt }] } : { prompt };
  let result = await call(action, args);
  assert.equal(result.details.task_id, taskId);
  assert.equal(result.details.status, "pending");
  result = await call(`${service}_task_retrieve`, { task_id: taskId, wait_seconds: 0 });
  assert.equal(result.details.status, "pending");
  assert.deepEqual(result.details.media_urls, []);
  result = await call(`${service}_task_retrieve`, { task_id: taskId, wait_seconds: 0 });
  assert.equal(result.details.status, "succeeded");
  assert.deepEqual(result.details.media_urls, [videoUrl]);
  result = await call(`${service}_tasks_retrieve_batch`, { ids: [taskId] });
  assert.equal(result.details.status, "succeeded");
  assert.deepEqual(result.details.media_urls, [videoUrl]);
  await assert.rejects(call(`${service}_task_retrieve`, { task_id: taskId, wait_seconds: 0 }), /does not match/);
  assert.deepEqual(requests.slice(2).map(({ url }) => url.pathname), [videoPath, taskPath, taskPath, taskPath, taskPath]);
  assert.deepEqual(requests.slice(3, 5).map(({ body }) => body.id), [taskId, taskId]);
  assert.deepEqual(requests[5].body, { action: "retrieve_batch", ids: [taskId] });

  if (service === "wan") {
    const first = { type: "first_frame", url: imageUrl };
    const ref = { type: "reference_image", url: imageUrl, reference_voice: "https://example.org/voice.mp3" };
    const refVideo = { type: "reference_video", url: videoUrl };
    const source = { type: "video", url: videoUrl };
    const edits = { model: "wan2.7-videoedit", media: [source], audio_setting: "origin" };
    const r2v = { model: "wan2.7-r2v", prompt, media: [refVideo] };
    for (const [tool, input] of [
      [action, { model: "wan2.7-t2v", prompt, duration: 3 }],
      [action, { model: "wan2.7-i2v", media: [first, { type: "driving_audio", url: ref.reference_voice }] }],
      [action, { model: "wan2.7-i2v", media: [{ type: "first_clip", url: videoUrl }] }],
      ["wan3_generate", { model: "wan2.7-r2v", prompt, media: [first, ref], duration: 15 }],
      [action, { model: "wan2.6-r2v-flash", prompt, media: [refVideo], duration: 2, audio: false }],
      [action, { ...edits, duration: 0 }],
      [action, edits],
    ]) {
      assert.ok(video.models.includes(input.model));
      replies.push({ task_id: taskId });
      await call(tool, { ...input, ...(input.media ? { media: JSON.stringify(input.media) } : {}) });
      assert.deepEqual(requests.at(-1).body, { resolution: "720P", ...input, async: true });
    }
    const beforeInvalid = requests.length;
    for (const input of [
      { model: "wan2.7-t2v", prompt, resolution: "480P" },
      { model: "wan2.7-t2v", prompt, media: [first] },
      { model: "wan2.7-i2v", media: [{ type: "last_frame", url: imageUrl }] },
      { ...r2v, media: [first] },
      { ...r2v, duration: 11 },
      { ...edits, duration: 1 },
      { ...edits, media: [source, source] },
      { model: "wan2.6-r2v-flash", prompt, media: Array(4).fill(refVideo) },
      { model: "wan3.0-video", prompt, duration: 0 },
    ]) await assert.rejects(call(action, input));
    assert.equal(requests.length, beforeInvalid, "invalid inputs must not submit a task");

    replies.push({ task_id: taskId }, final);
    const edited = await video.generateVideo({
      model: edits.model, prompt, inputVideos: [{ url: videoUrl }], cfg, timeoutMs: 15000,
      durationSeconds: 0, providerOptions: { audio_setting: "origin" },
    });
    assert.equal(edited.metadata.taskId, taskId);
    assert.deepEqual(requests.at(-2).body, { ...edits, prompt, duration: 0, resolution: "720P", async: true });
    assert.deepEqual(requests.at(-1).body, { action: "retrieve", id: taskId });
  }

  if (service === "seedance") {
    assert.equal(Object.hasOwn(requests[0].body, "resolution"), false);
    assert.equal(Object.hasOwn(requests[0].body, "generate_audio"), false);
    for (const model of [
      "doubao-seedance-1-0-pro-250528",
      "doubao-seedance-1-0-pro-fast-251015",
      "doubao-seedance-1-0-lite-t2v-250428",
      "doubao-seedance-1-5-pro-251215",
    ]) {
      replies.push({ task_id: taskId });
      await call(action, { model, content: [{ type: "text", text: prompt }] });
      const body = requests.at(-1).body;
      assert.equal(body.model, model);
      assert.equal(Object.hasOwn(body, "resolution"), false);
      assert.equal(Object.hasOwn(body, "generate_audio"), false);
    }
    replies.push({ task_id: taskId });
    await call(action, {
      model: "doubao-seedance-1-5-pro-251215",
      content: [{ type: "text", text: prompt }],
      resolution: "480p",
      generate_audio: false,
    });
    assert.equal(requests.at(-1).body.resolution, "480p");
    assert.equal(requests.at(-1).body.generate_audio, false);
    replies.push({ task_id: taskId });
    await call(action, {
      model: "doubao-seedance-1-5-pro-251215",
      content: [{ type: "text", text: prompt }],
      generate_audio: true,
      duration: 4,
    });
    assert.equal(requests.at(-1).body.generate_audio, true);
    assert.equal(requests.at(-1).body.duration, 4);
    for (const frames of [29, 121, 289]) {
      replies.push({ task_id: taskId });
      await call(action, {
        model: "doubao-seedance-1-0-pro-250528",
        content: [{ type: "text", text: prompt }],
        frames,
        duration: 5,
      });
      assert.equal(requests.at(-1).body.frames, frames);
      assert.equal(Object.hasOwn(requests.at(-1).body, "duration"), false);
    }
  }

  if (service === "grok") {
    const choices = [{ message: { role: "assistant", content: "Hello" } }];
    const messages = [{ role: "user", content: "Say hello" }];
    replies.push({ choices });
    const chat = await call("grok_chat_completions", { model: "grok-4.7", messages });
    assert.deepEqual(chat.details.result.choices, choices);
    const { url, body } = requests.at(-1);
    assert.equal(url.pathname, "/grok/chat/completions");
    assert.deepEqual(body.messages, messages);
    assert.equal(body.stream, false);
  }

  if (service === "minimax") {
    const count = requests.length;
    await assert.rejects(call("minimax_delete_task", { id: taskId }), /confirm/);
    await assert.rejects(call("minimax_delete_task", { id: " ", confirm: true }), /specific MiniMax task ID/);
    assert.equal(requests.length, count);
  }

  assert.equal(replies.length, 0);
  for (const request of requests) {
    assert.equal(request.url.origin, "https://api.acedata.cloud");
    assert.equal(request.method, "POST");
    assert.equal(request.redirect, "error");
    assert.equal(request.authorization, `Bearer ${key}`);
  }
} finally {
  globalThis.fetch = originalFetch;
}
console.log(`Installed ${id} passed native generation and optional original-task fixtures.`);
