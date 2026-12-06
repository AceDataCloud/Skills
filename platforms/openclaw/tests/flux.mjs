import assert from "node:assert/strict";
import { captureRequests, imageTask, loadImagePlugin, output, taskId } from "./image-fixture.mjs";

const { call, config, imageProvider, videoProvider } = await loadImagePlugin("ace-flux");
assert.ok(imageProvider.models.includes("flux-2-pro"));
assert.deepEqual(videoProvider.models, ["flux-3"]);
const video = "https://example.test/boat.mp4";
const frame = "https://example.test/frame.png";
const requests = captureRequests([
  Response.json({ success: true, data: [{ video_url: video }] }),
  Response.json({ task_id: taskId }),
  Response.json(imageTask(1780000000, [{ image_url: output }])),
]);
const clip = await videoProvider.generateVideo({
  provider: "ace-flux", model: "flux-3", prompt: "Animate the paper boat",
  inputImages: [{ url: frame }], cfg: config,
});
assert.deepEqual(clip.videos, [{ url: video, mimeType: "video/mp4" }]);
const submitted = await call("flux_generate_image", { model: "flux-2-pro", prompt: "A paper boat" });
assert.equal(submitted.task_id, taskId);
const result = await call("flux_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(result.status, "succeeded");
assert.deepEqual(result.media_urls, [output]);
assert.deepEqual(requests.map(row => row.path), ["/flux/videos", "/flux/images", "/flux/tasks"]);
assert.equal(requests[0].body.mode, "i2v");
assert.deepEqual(requests[0].body.keyframes, [frame]);
assert.equal(requests[1].body.model, "flux-2-pro");
assert.equal(requests[2].body.id, taskId);
