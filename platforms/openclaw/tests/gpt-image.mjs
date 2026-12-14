import assert from "node:assert/strict";
import { captureRequests, image, imageTask, loadImagePlugin, taskId } from "./image-fixture.mjs";

const { call, config, imageProvider } = await loadImagePlugin("ace-gpt-image");
assert.equal(imageProvider.models.length, 20);
assert.equal(imageProvider.capabilities.edit.maxInputImagesByModel, undefined);
const rejected = captureRequests([]);
for (const model of ["dall-e-2", "dall-e-3", "gpt-image-1", "gpt-image-1.5"]) {
  assert.ok(!imageProvider.models.includes(model));
  await assert.rejects(call("gpt_image_generate_image", { model, prompt: "A paper boat" }));
  await assert.rejects(call("gpt_image_edit_image", {
    model, prompt: "Edit this boat", image_urls: ["https://example.test/boat.png"],
  }));
  for (const inputImages of [undefined, [image]]) {
    await assert.rejects(imageProvider.generateImage({
      provider: "ace-gpt-image", model, prompt: "A paper boat", inputImages, cfg: config,
    }), /Unsupported model/);
  }
}
assert.equal(rejected.length, 0);
assert.equal(imageProvider.capabilities.edit.maxInputImages, 16);
assert.ok(imageProvider.capabilities.output.qualitiesByModel["gpt-image-2.6-flare:reverse"].includes("xhigh"));
const requests = captureRequests([
  Response.json({ task_id: taskId }),
  Response.json(imageTask(null, [{ image_url: "https://example.test/preview.png" }])),
  Response.json(imageTask(1780000000, [{ b64_json: "aW1hZ2U=" }])),
  Response.json({ error: "fixture" }, { status: 400 }),
]);
const submitted = await call("gpt_image_generate_image", {
  prompt: "A rotating paper boat", model: "gpt-image-2.6-flare:official",
  output_format: "gif", frame_count: 9, frame_duration_ms: 200,
});
assert.equal(submitted.task_id, taskId);
const pending = await call("gpt_image_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(pending.status, "pending");
assert.deepEqual(pending.media_urls, []);
const final = await call("gpt_image_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(final.status, "succeeded");
assert.deepEqual(final.data, [{ b64_json: "aW1hZ2U=" }]);
await assert.rejects(imageProvider.generateImage({
  provider: "ace-gpt-image", model: "nano-banana-2.1", prompt: "Edit this boat", inputImages: [image], cfg: config,
}), /HTTP 400/);
assert.deepEqual(requests.map(row => row.path), [
  "/openai/images/generations", "/openai/tasks", "/openai/tasks", "/openai/images/edits",
]);
assert.equal(requests[0].body.output_format, "gif");
assert.equal(requests[0].body.frame_count, 9);
assert.ok(requests.slice(1, 3).every(row => row.body.id === taskId));
assert.ok(requests[3].body instanceof FormData);
assert.equal(requests[3].body.get("model"), "nano-banana-2.1");
assert.deepEqual(Buffer.from(await requests[3].body.get("image").arrayBuffer()), image.buffer);
