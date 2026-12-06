import assert from "node:assert/strict";
import { captureRequests, image, loadImagePlugin, output, taskId } from "./image-fixture.mjs";

const { call, config, imageProvider } = await loadImagePlugin("ace-qwen-image");
const model = "qwen-image-3.0-pro";
assert.deepEqual(imageProvider.models, ["qwen-image-3.0", model]);
assert.equal(imageProvider.capabilities.edit.maxInputImages, 3);
const requests = captureRequests([
  Response.json({ error: "fixture" }, { status: 400 }),
  Response.json({ task_id: taskId }),
  Response.json({ id: taskId, finished_at: 1780000000, response: {
    success: true, data: [{ image_url: output }], api_key: "hidden-fixture-value",
  } }),
]);
await assert.rejects(imageProvider.generateImage({
  provider: "ace-qwen-image", model, prompt: "Edit this paper boat", size: "1024x1024",
  count: 2, inputImages: [image], cfg: config,
}), /HTTP 400/);
const submitted = await call("qwen_image", { model, prompt: "A paper boat" });
assert.equal(submitted.task_id, taskId);
const final = await call("qwen_image_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(final.status, "succeeded");
assert.deepEqual(final.media_urls, [output]);
assert.ok(!JSON.stringify(final).includes("hidden-fixture-value"));
assert.deepEqual(requests.map(row => row.path), ["/qwen-image/images", "/qwen-image/images", "/qwen-image/tasks"]);
assert.equal(requests[0].body.size, "1024*1024");
assert.equal(requests[0].body.n, 2);
assert.deepEqual(requests[0].body.image_urls, [`data:image/png;base64,${image.buffer.toString("base64")}`]);
assert.equal(requests[2].body.id, taskId);
