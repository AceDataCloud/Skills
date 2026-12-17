import assert from "node:assert/strict";
import { captureRequests, loadImagePlugin, taskId } from "./image-fixture.mjs";

const { call, config, imageProvider, videoProvider } = await loadImagePlugin("ace-midjourney");
assert.deepEqual(imageProvider.models, ["midjourney"]);
assert.deepEqual(videoProvider.models, ["midjourney-video"]);
const requests = captureRequests([
  Response.json({ error: "private fixture detail" }, { status: 403 }),
  Response.json({ error: "private fixture detail" }, { status: 403 }),
  Response.json({ task_id: taskId }),
  Response.json({ id: taskId, finished_at: 1780000000, response: { success: false, state: "failed" } }),
]);
await assert.rejects(imageProvider.generateImage({
  provider: "ace-midjourney", model: "midjourney", prompt: "A paper boat", cfg: config,
}), /^Error: Ace Data Cloud HTTP 403\.$/);
await assert.rejects(videoProvider.generateVideo({
  provider: "ace-midjourney", model: "midjourney-video", prompt: "Animate this boat",
  inputImages: [{ url: "https://example.test/frame.png" }], cfg: config,
}), /^Error: Ace Data Cloud HTTP 403\.$/);
const submitted = await call("midjourney_imagine", { prompt: "A paper boat", version: "9", thinking: true });
assert.equal(submitted.task_id, taskId);
assert.equal(submitted.status, "pending");
await assert.rejects(call("midjourney_task_retrieve", { task_id: taskId, wait_seconds: 0 }), /task failed/);
assert.deepEqual(requests.map(row => row.path), [
  "/midjourney/imagine", "/midjourney/videos", "/midjourney/imagine", "/midjourney/tasks",
]);
assert.equal(requests[2].body.version, "9");
assert.equal(requests[2].body.thinking, true);
assert.ok(!Object.hasOwn(requests[2].body, "model"));
assert.deepEqual(requests[3].body, { action: "retrieve", id: taskId });
