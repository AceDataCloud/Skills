import assert from "node:assert/strict";
import { captureRequests, imageTask, loadImagePlugin, output, taskId } from "./image-fixture.mjs";

const { call, imageProvider } = await loadImagePlugin("ace-seedream");
const model = "doubao-seedream-5-5-261028";
assert.equal(imageProvider.models.length, 6);
assert.ok(imageProvider.models.includes(model));
assert.equal(imageProvider.capabilities.edit.maxInputImagesByModel[model], 10);
const requests = captureRequests([
  Response.json({ task_id: taskId }),
  Response.json(imageTask(null, [{ image_url: "https://example.test/preview.png" }])),
  Response.json(imageTask(1780000000, [{ image_url: output }, { error: { code: "fixture" } }])),
]);
const options = { max_images: 4, text_recognition: true };
const submitted = await call("seedream_decompose_image", {
  model, image: "https://example.test/fixture.png", layer_decomposition_options: options,
});
assert.equal(submitted.task_id, taskId);
const pending = await call("seedream_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(pending.status, "pending");
assert.deepEqual(pending.media_urls, []);
const final = await call("seedream_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(final.status, "partial");
assert.deepEqual(final.media_urls, [output]);
assert.deepEqual(requests.map(row => row.path), ["/seedream/images", "/seedream/tasks", "/seedream/tasks"]);
assert.equal(requests[0].body.model, model);
assert.equal(requests[0].body.layer_decomposition, true);
assert.deepEqual(requests[0].body.layer_decomposition_options, options);
assert.ok(requests.slice(1).every(row => row.body.id === taskId));
