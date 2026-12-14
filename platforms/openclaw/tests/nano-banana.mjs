import assert from "node:assert/strict";
import { captureRequests, image, imageTask, loadImagePlugin, output, taskId } from "./image-fixture.mjs";

const { call, config, imageProvider } = await loadImagePlugin("ace-nano-banana");
assert.ok(imageProvider.models.includes("nano-banana-3"));
assert.ok(!imageProvider.models.includes("nano-banana-3:official"));
for (const ratio of ["auto", "21:9", "5:4", "4:5", "1:4", "4:1", "1:8", "8:1"]) {
  assert.ok(imageProvider.capabilities.geometry.aspectRatios.includes(ratio));
}
assert.equal(imageProvider.capabilities.edit.supportsResolution, true);
assert.deepEqual(imageProvider.capabilities.geometry.resolutions, ["1K", "2K", "4K", "8K"]);
assert.deepEqual(imageProvider.capabilities.geometry.resolutionsByModel["nano-banana-3"], ["1K", "2K", "4K", "8K"]);
assert.deepEqual(imageProvider.capabilities.geometry.resolutionsByModel["nano-banana-2-lite"], ["1K"]);
assert.deepEqual(imageProvider.capabilities.geometry.resolutionsByModel["nano-banana-pro"], ["1K", "2K", "4K"]);
assert.deepEqual(imageProvider.capabilities.output.backgroundsByModel["nano-banana-3"], ["auto", "opaque", "transparent"]);
assert.deepEqual(imageProvider.capabilities.output.backgroundsByModel["nano-banana-pro"], []);
const requests = captureRequests([
  Response.json({ error: "fixture" }, { status: 400 }),
  Response.json(imageTask(null, [{ image_url: "https://example.test/preview.png" }])),
  Response.json(imageTask(1780000000, [{ image_url: output }])),
]);
await assert.rejects(imageProvider.generateImage({
  provider: "ace-nano-banana", model: "nano-banana-3", prompt: "Edit this boat",
  inputImages: [image], aspectRatio: "8:1", resolution: "4K", cfg: config,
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
assert.equal(requests[0].body.model, "nano-banana-3");
assert.equal(requests[0].body.aspect_ratio, "8:1");
assert.equal(requests[0].body.resolution, "4K");
assert.ok(requests.slice(1).every(row => row.body.id === taskId));

const ratios = ["21:9", "5:4", "4:5", "1:4", "4:1", "1:8", "8:1"];
const submissions = captureRequests(ratios.map(() => Response.json({ success: true, task_id: taskId }))
  .concat([
    Response.json({ success: true, task_id: taskId }),
    Response.json(imageTask(null, [{ image_url: "https://example.test/preview.png" }])),
    Response.json(imageTask(1780000000, [{ image_url: output }])),
  ]));
await assert.rejects(call("nano_banana_generate_image", {
  prompt: "A paper boat", model: "nano-banana-3:official",
}));
await assert.rejects(call("nano_banana_generate_image", {
  prompt: "A paper boat", model: "nano-banana-3", count: 5,
}));
await assert.rejects(call("nano_banana_edit_image", {
  prompt: "Edit this boat", model: "nano-banana-3",
}));
assert.equal(submissions.length, 0);
for (const [index, ratio] of ratios.entries()) {
  const resolution = ["1K", "2K", "4K"][index % 3];
  const result = await call("nano_banana_generate_image", {
    prompt: "A paper boat", model: "nano-banana-3", aspect_ratio: ratio, resolution, count: 2,
  });
  assert.equal(result.task_id, taskId);
  assert.equal(submissions[index].body.model, "nano-banana-3");
  assert.equal(submissions[index].body.aspect_ratio, ratio);
  assert.equal(submissions[index].body.resolution, resolution);
  assert.equal(submissions[index].body.count, 2);
}
await call("nano_banana_edit_image", {
  prompt: "Edit this boat", model: "nano-banana-3", image_urls: [output], resolution: "2K",
});
assert.equal(submissions.at(-1).body.action, "edit");
assert.equal(submissions.at(-1).body.model, "nano-banana-3");
assert.deepEqual(submissions.at(-1).body.image_urls, [output]);
assert.ok(!Object.hasOwn(submissions.at(-1).body, "aspect_ratio"));
assert.ok(submissions.every(row => row.path === "/nano-banana/images"));
const editPending = await call("nano_banana_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(editPending.status, "pending");
assert.deepEqual(editPending.media_urls, []);
const editFinal = await call("nano_banana_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(editFinal.status, "succeeded");
assert.deepEqual(editFinal.media_urls, [output]);
assert.ok(submissions.slice(-2).every(row => row.path === "/nano-banana/tasks" && row.body.id === taskId));

const framingRequests = captureRequests(imageProvider.models.flatMap(() => [
  Response.json({ task_id: taskId }), Response.json({ task_id: taskId }),
  Response.json({ error: "fixture" }, { status: 400 }),
]));
for (const model of imageProvider.models) {
  await call("nano_banana_edit_image", { prompt: "Sharpen to 2K", model, image_urls: [output] });
  assert.ok(!Object.hasOwn(framingRequests.at(-1).body, "aspect_ratio"));
  await call("nano_banana_edit_image", {
    prompt: "Make this landscape", model, image_urls: [output], aspect_ratio: "auto",
  });
  assert.equal(framingRequests.at(-1).body.aspect_ratio, "auto");
  await assert.rejects(imageProvider.generateImage({
    provider: "ace-nano-banana", model, prompt: "Sharpen this boat", inputImages: [image], cfg: config,
  }), /HTTP 400/);
  assert.ok(!Object.hasOwn(framingRequests.at(-1).body, "aspect_ratio"));
}
assert.equal(framingRequests.length, imageProvider.models.length * 3);

const layers = [
  { z_index: 0, image_url: "https://example.test/base.png" },
  { z_index: 1, image_url: "https://example.test/subject.png" },
  { z_index: 2, image_url: "https://example.test/title.png" },
];
const layerRequests = captureRequests([
  ...Array.from({ length: 5 }, () => Response.json({ success: true, task_id: taskId })),
  Response.json(imageTask(null, layers.slice(0, 1))),
  Response.json(imageTask(1780000000, layers)),
]);
for (const args of [
  { model: "nano-banana-2", resolution: "8K" },
  { model: "nano-banana-pro", background: "transparent" },
  { model: "nano-banana-2.1", background: "auto" },
  { model: "nano-banana-2", layers: true },
  { model: "nano-banana-3", layers: true, count: 2 },
  { model: "nano-banana-3", layers: true, background: "transparent" },
]) {
  await assert.rejects(call("nano_banana_generate_image", { prompt: "A paper boat", ...args }), /Nano Banana|nano-banana-3/);
}
assert.equal(layerRequests.length, 0);
await assert.rejects(imageProvider.generateImage({
  provider: "ace-nano-banana", model: "nano-banana-pro", prompt: "A boat", resolution: "8K", cfg: config,
}), /nano-banana-3/);
assert.equal(layerRequests.length, 0);
await call("nano_banana_generate_image", {
  prompt: "A paper boat", model: "nano-banana-3", resolution: "8K", background: "transparent",
});
assert.equal(layerRequests[0].body.resolution, "8K");
assert.equal(layerRequests[0].body.background, "transparent");
assert.equal(layerRequests[0].body.count, 1);
await call("nano_banana_edit_image", {
  prompt: "Isolate the boat", model: "nano-banana-3", image_urls: [output], resolution: "8K", background: "transparent",
});
assert.equal(layerRequests[1].body.action, "edit");
assert.equal(layerRequests[1].body.resolution, "8K");
assert.equal(layerRequests[1].body.background, "transparent");
for (const background of [undefined, "auto", "opaque"]) {
  await call("nano_banana_edit_image", {
    prompt: "Separate background, subject and title into aligned layers", model: "nano-banana-3",
    image_urls: [output], resolution: "1K", layers: true, background,
  });
  const body = layerRequests.at(-1).body;
  assert.equal(body.layers, true);
  assert.equal(body.count, 1);
  assert.equal(body.background, background);
  assert.deepEqual(body.image_urls, [output]);
}
assert.ok(layerRequests.every(row => row.path === "/nano-banana/images" && row.body.async === true));
const layerPending = await call("nano_banana_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(layerPending.status, "pending");
assert.deepEqual(layerPending.media_urls, []);
const layerFinal = await call("nano_banana_task_retrieve", { task_id: taskId, wait_seconds: 0 });
assert.equal(layerFinal.status, "succeeded");
assert.deepEqual(layerFinal.media_urls, layers.map(layer => layer.image_url));
assert.deepEqual(layerFinal.data, layers);
assert.ok(layerRequests.slice(-2).every(row => row.path === "/nano-banana/tasks" && row.body.id === taskId));
