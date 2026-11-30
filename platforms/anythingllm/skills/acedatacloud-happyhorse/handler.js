// scripts/build_anythingllm_media.py embeds one product specification here.
const product = {
  "name": "HappyHorse",
  "tasks": "/happyhorse/tasks",
  "operations": {
    "generate": {
      "path": "/happyhorse/videos",
      "fields": [
        "model",
        "prompt",
        "resolution",
        "ratio",
        "duration",
        "watermark",
        "audio_setting",
        "seed",
        "callback_url",
        "async"
      ],
      "paid": true,
      "required": [
        "model",
        "prompt"
      ],
      "action": "generate",
      "async": true
    },
    "image_to_video": {
      "path": "/happyhorse/videos",
      "fields": [
        "model",
        "prompt",
        "image_url",
        "resolution",
        "ratio",
        "duration",
        "watermark",
        "audio_setting",
        "seed",
        "callback_url",
        "async"
      ],
      "paid": true,
      "required": [
        "model",
        "image_url"
      ],
      "action": "image_to_video",
      "async": true
    },
    "reference_to_video": {
      "path": "/happyhorse/videos",
      "fields": [
        "model",
        "prompt",
        "image_urls",
        "resolution",
        "ratio",
        "duration",
        "watermark",
        "audio_setting",
        "seed",
        "callback_url",
        "async"
      ],
      "paid": true,
      "required": [
        "model",
        "prompt",
        "image_urls"
      ],
      "action": "reference_to_video",
      "async": true
    },
    "edit_video": {
      "path": "/happyhorse/videos",
      "fields": [
        "model",
        "prompt",
        "video_url",
        "resolution",
        "ratio",
        "duration",
        "watermark",
        "audio_setting",
        "seed",
        "callback_url",
        "async"
      ],
      "paid": true,
      "required": [
        "model",
        "prompt",
        "video_url"
      ],
      "action": "video_edit",
      "async": true
    }
  }
};
const taskIdPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const failedStates = new Set(["failed", "error", "cancelled", "canceled", "rejected"]);
const finishedStates = new Set(["completed", "succeeded", "success"]);

const stringify = (value) => JSON.stringify(value);
const error = (message) => stringify({ error: message });
const record = (value) => value && typeof value === "object" && !Array.isArray(value);

function safeOutput(entry) {
  if (!record(entry)) return {};
  const result = {};
  for (const field of ["id", "asset_id", "type", "asset_type", "state", "status", "name", "title", "lyric", "lyrics", "resolution", "size"]) {
    if (typeof entry[field] === "string") result[field] = entry[field];
  }
  for (const field of ["url", "audio_url", "image_url", "video_url", "asset_url", "last_frame_url"]) {
    try {
      const url = new URL(entry[field]);
      if (url.protocol === "https:" && !url.username && !url.password) result[field] = url.href;
    } catch { /* An absent or invalid optional URL is omitted. */ }
  }
  for (const field of ["duration", "expires_at"]) {
    if (typeof entry[field] === "number") result[field] = entry[field];
  }
  return result;
}

function resultRows(result) {
  const nested = product.resultContent ? result?.data?.content : null;
  const items = nested ?? result?.data?.items ?? result?.items ?? result?.data ?? result;
  return Array.isArray(items) ? items : [items];
}

function outputs(result) {
  return resultRows(result).map(safeOutput).filter((value) => Object.keys(value).length);
}

function lookupResult(task, id) {
  const direct = record(task) && !Object.hasOwn(task, "response") && !Object.hasOwn(task, "id");
  const result = direct ? task : typeof task?.response === "string" ? JSON.parse(task.response) : task?.response;
  if ((direct ? task.task_id : task?.id)?.toLowerCase?.() !== id ||
      (result?.task_id != null && result.task_id?.toLowerCase?.() !== id)) {
    return error(`${product.name} returned a different task or an unexpected response.`);
  }
  if (product.lookupModelPrefix) {
    const request = typeof task.request === "string" ? JSON.parse(task.request) : task.request;
    if (typeof request?.model !== "string" || !request.model.startsWith(product.lookupModelPrefix)) {
      return error(`The stored task does not identify a ${product.name} model.`);
    }
  }
  const states = [task.state, task.status, result?.state, result?.status, result?.data?.state, result?.data?.status,
    ...resultRows(result).flatMap((item) => [item?.state, item?.status])]
    .filter((state) => typeof state === "string").map((state) => state.toLowerCase());
  if (states.includes("partial_failed")) return stringify({ task_id: id, status: "partial_failed" });
  if (result?.success === false || states.some((state) => failedStates.has(state))) {
    return stringify({ task_id: id, status: "failed" });
  }
  if (states.some((state) => ["pending", "processing", "queued", "running", "submitted"].includes(state))) {
    return stringify({ task_id: id, status: states.includes("running") || states.includes("processing") ? "running" : "pending" });
  }
  const finished = states.some((state) => finishedStates.has(state)) ||
    (typeof task.finished_at === "number" && task.finished_at > 0);
  if (!finished) {
    return stringify({ task_id: id, status: typeof task.started_at === "number" && task.started_at > 0 ? "running" : "pending" });
  }
  const data = outputs(result);
  if (!data.some((item) => Object.keys(item).some((key) => key.endsWith("url") ||
      ["asset_id", "lyrics", "lyric"].includes(key)))) {
    return error(`${product.name} did not return a finished output.`);
  }
  return stringify({ task_id: id, status: "succeeded", outputs: data });
}

function buildRequest(operation, raw, task_id) {
  if (operation === "lookup") {
    const id = typeof task_id === "string" ? task_id.trim().toLowerCase() : "";
    if (!taskIdPattern.test(id)) throw new Error(`Enter an existing ${product.name} task ID.`);
    return { id, action: "retrieve" };
  }
  const specification = product.operations[operation];
  let body;
  try { body = JSON.parse(raw || "{}"); } catch { throw new Error("request_json must be a JSON object."); }
  if (!record(body)) throw new Error("request_json must be a JSON object.");
  for (const field of Object.keys(body)) {
    if (!specification.fields.includes(field)) throw new Error("request_json contains a field outside this operation.");
  }
  for (const field of specification.required ?? []) {
    if (body[field] == null || body[field] === "") throw new Error(`request_json requires ${field}.`);
  }
  if (specification.action) body.action = specification.action;
  if (specification.actions && !specification.actions.includes(body.action)) {
    throw new Error("Use an action supported by this product operation.");
  }
  if (specification.modelPrefix && (typeof body.model !== "string" || !body.model.startsWith(specification.modelPrefix))) {
    throw new Error(`Select a public ${product.name} model explicitly.`);
  }
  if (product.lookupModelPrefix && body.response_format != null && body.response_format !== "url") {
    throw new Error("This Skill returns media links. Use the url response format.");
  }
  if (specification.async) body.async = true;
  return body;
}

module.exports.runtime = {
  handler: async function ({ operation = "lookup", task_id, request_json, confirm_paid = false } = {}) {
    const token = typeof this.runtimeArgs?.ACEDATACLOUD_API_TOKEN === "string"
      ? this.runtimeArgs.ACEDATACLOUD_API_TOKEN.trim() : "";
    if (!token || /\s/.test(token) || token.startsWith("platform-")) {
      return error("Set the raw Ace Data Cloud service API token in the skill settings.");
    }
    const specification = operation === "lookup" ? { path: product.tasks } : product.operations[operation];
    if (!specification || (operation !== "lookup" && !Object.hasOwn(product.operations, operation))) {
      return error(`Choose a supported ${product.name} operation.`);
    }
    if (specification.paid && confirm_paid !== true) {
      return error("This operation may incur charges. Set confirm_paid to true after the user approves it.");
    }
    let body;
    try { body = buildRequest(operation, request_json, task_id); } catch (issue) { return error(issue.message); }
    if (specification.paid) {
      if (typeof this.requestToolApproval !== "function" || typeof this.super?.requestToolApproval !== "function") {
        return error("Open this operation in an AnythingLLM session with interactive tool approval.");
      }
      try {
        const approval = await this.requestToolApproval({
          payload: { product: product.name, operation },
          description: `Allow ${product.name} to run ${operation}? This service operation may incur charges.`,
        });
        if (approval?.approved !== true) return error("The user did not approve this operation.");
      } catch {
        return error("AnythingLLM could not confirm approval for this operation.");
      }
    }

    try {
      const response = await fetch(`https://api.acedata.cloud${specification.path}`, {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
        redirect: "error",
      });
      if (!response.ok) return error(`${product.name} request returned HTTP ${response.status}.`);
      const result = await response.json();
      if (operation === "lookup") return lookupResult(result, body.id);
      if (result?.success === false) return stringify({ status: "failed" });
      if (specification.async) {
        if (typeof result?.task_id !== "string" || !taskIdPattern.test(result.task_id)) {
          return error(`${product.name} did not return a task ID. Check task history before submitting again.`);
        }
        return stringify({ task_id: result.task_id, status: "submitted" });
      }
      return stringify({ status: "succeeded", outputs: outputs(result) });
    } catch {
      return error(specification.paid
        ? `${product.name} could not confirm the paid request. Check task history before submitting again.`
        : `${product.name} could not complete the lookup.`);
    }
  },
};
