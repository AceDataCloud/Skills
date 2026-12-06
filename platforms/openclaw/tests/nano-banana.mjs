import assert from "node:assert/strict";
import { captureRequests, image, imageTask, loadImagePlugin, output, taskId } from "./image-fixture.mjs";

const { call, config, imageProvider } = await loadImagePlugin("ace-nano-banana");
assert.ok(imageProvider.capabilities.geometry.aspectRatios.includes("auto"));
assert.equal(imageProvider.capabilities.edit.supportsResolution, true);
const requests = captureRequests([
  Response.json({ error: "fixture" }, { status: 400 }),
  Response.json(imageTask(null, [{ image_url: "https://example.test/preview.png" }])),
  Response.json(imageTask(1780000000, [{ image_url: output }])),
]);
await assert.rejects(imageProvider.generateImage({
  provider: "ace-nano-banana", model: "nano-banana-2.1", prompt: "Edit this boat",
  inputImages: [image], aspectRatio: "auto", resolution: "4K", cfg: config,
}), /HTTP 400/);
await assert.rejects(call("nano_banana_generate_image", {
  prompt: "A paper boat", model: "nano-banana-2-lite", resolution: "2K",
}), /1K/);
const pending = await call("nano_banana_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(pending.status, "pending");
assert.deepEqual(pending.media_urls, []);
const final = await call("nano_banana_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(final.status, "succeeded");
assert.deepEqual(final.media_urls, [output]);
assert.deepEqual(requests.map(row => row.path), ["/nano-banana/images", "/nano-banana/tasks", "/nano-banana/tasks"]);
assert.equal(requests[0].body.action, "edit");
assert.equal(requests[0].body.aspect_ratio, "auto");
assert.equal(requests[0].body.resolution, "4K");
assert.ok(requests.slice(1).every(row => row.body.id === taskId));
