import { Ajv2020 } from "ajv/dist/2020.js";
import { adaptParameters, finalizePayload, webUrl } from "./parameters.js";
import { prepareLocalization, restoreLocalization } from "./localization.js";
import { originalReference, prepareWebExtrator, safeWebError, settleWebExtrator } from "./webextrator.js";
const BASE = "https://api.acedata.cloud";
const ajv = new Ajv2020({
  strict: false,
  allErrors: false,
  validateFormats: false,
});
const validators = new WeakMap();
const FAILED = new Set(["failed", "error", "cancelled", "canceled", "rejected"]);
const COMPLETE = new Set(["complete", "completed", "succeeded", "succeed", "success", "finished"]);
const sensitive =
  /^(request|request_body|headers|user_id|actor_user_id|credential_id|authorization_id|application_id|api_key|access_token|refresh_token|authorization|actual_model|provider_route)$|supplier|upstream|(?:^|_)secret(?:_|$)|^internal/i;
export const record = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
function taskReference(value) {
  const ref = typeof value === "string" ? value : "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref)
    ? ref.toLowerCase()
    : ref;
}
export function cleanResult(x) {
  if (Array.isArray(x)) return x.map(cleanResult);
  if (x && typeof x === "object")
    return Object.fromEntries(
      Object.entries(x)
        .filter(([k]) => !sensitive.test(k))
        .map(([k, v]) => [
          k,
          k === "error" && v
            ? {
                code: "api_error",
                message: "Operation failed; inspect its task or trace ID.",
              }
            : cleanResult(v),
        ]),
    );
  return x;
}
export function mediaUrls(x) {
  const result = new Set();
  function walk(n) {
    if (Array.isArray(n)) {
      n.forEach(walk);
      return;
    }
    for (const [key, value] of Object.entries(record(n))) {
      if (
        ["url", "image_url", "audio_url", "video_url", "file_url", "model_url", "raw_image_url"].includes(
          key,
        ) &&
        typeof value === "string" &&
        /^https:\/\//.test(value)
      )
        result.add(value);
      else if (typeof value === "object") walk(value);
    }
  }
  walk(x);
  return [...result];
}
function finishedAt(value) {
  if (typeof value === "number") return Number.isFinite(value) && value > 0;
  if (typeof value !== "string" || !value.trim()) return false;
  const numeric = Number(value);
  if (Number.isFinite(numeric)) return numeric > 0;
  const date = Date.parse(value);
  return Number.isFinite(date) && date > 0;
}
function imageItems(value) {
  const data = record(value).data;
  if (!Array.isArray(data)) return [];
  return data.filter((item) => {
    const row = record(item);
    return (
      !row.error &&
      row.success !== false &&
      ![row.state, row.status].some((state) => typeof state === "string" && FAILED.has(state.toLowerCase()))
    );
  });
}
function hasImage(value) {
  return imageItems(value).some((item) => {
    const row = record(item);
    if (typeof row.b64_json === "string" && row.b64_json.trim()) return true;
    return [row.url, row.image_url].some(
      (url) => typeof url === "string" && /^(https?:\/\/|data:image\/[^;,]+;base64,\S+)/i.test(url),
    );
  });
}
function validate(value, schema, context) {
  let fn = validators.get(schema);
  if (!fn) {
    fn = ajv.compile(schema);
    validators.set(schema, fn);
  }
  if (!fn(value))
    throw new Error(
      `Invalid ${context}${fn.errors?.[0]?.instancePath ?? ""}: ${fn.errors?.[0]?.keyword ?? "schema"} constraint.`,
    );
}
function coerce(value, schema) {
  const type = schema.type;
  if (typeof value !== "string") return value;
  const alternatives = [
    ...(Array.isArray(schema.oneOf) ? schema.oneOf : []),
    ...(Array.isArray(schema.anyOf) ? schema.anyOf : []),
  ].map((s) => record(s).type);
  const types = [...(Array.isArray(type) ? type : [type]), ...alternatives];
  if (types.some((t) => t === "array" || t === "object") && /^[\[{]/.test(value.trim())) {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error("Object/array parameters must contain valid JSON.");
    }
  }
  if (["array", "object"].includes(String(type))) {
    try {
      return JSON.parse(value);
    } catch {
      if (type === "array" && record(schema.items).type === "string")
        return value
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
      throw new Error("Object/array parameters must contain valid JSON.");
    }
  }
  if ((type === "number" || type === "integer") && value.trim() !== "") return Number(value);
  if (types.some((t) => t === "number" || t === "integer") && /^[-+]?\d+(\.\d+)?$/.test(value))
    return Number(value);
  if (type === "boolean" && ["true", "false"].includes(value)) return value === "true";
  return value;
}
function permits(schema, name, values) {
  if (name in record(schema.properties)) return true;
  for (const group of ["oneOf", "anyOf", "allOf"]) {
    for (const s of Array.isArray(schema[group]) ? schema[group] : []) {
      const props = record(s.properties);
      if (
        ["action", "mode"].every((k) => {
          const d = record(props[k]);
          return (
            values[k] === undefined ||
            (!d.enum && d.const === undefined) ||
            (Array.isArray(d.enum) ? d.enum : [d.const]).includes(values[k])
          );
        }) &&
        permits(s, name, values)
      )
        return true;
    }
  }
  return false;
}
export function prepare(service, tool, parameters) {
  let endpoint = service.endpoints[tool];
  if (!endpoint) throw new Error("Unknown service operation.");
  if (endpoint.selector) {
    const selection = endpoint.selector[String(parameters.action ?? endpoint.selector_default)];
    if (!selection) throw new Error("Unsupported operation.");
    endpoint = service.endpoints[selection];
  }
  const params = adaptParameters(
    service.id,
    Object.fromEntries(Object.entries(parameters).filter(([, v]) => v !== undefined && v !== null)),
    endpoint,
  );
  if (service.id === "shorturl" && params.confirm !== true)
    throw new Error("Set confirm=true only when the user requested creating this short link.");
  if (service.id === "acemusic") {
    for (const [key, fixed] of Object.entries(endpoint.fixed ?? {})) {
      if (key in params && params[key] !== fixed)
        throw new Error(`Unsupported ${key} for this ACE Music operation.`);
    }
  }
  const values = {
    ...endpoint.defaults,
    ...params,
    ...endpoint.fixed,
  };
  const allowed = new Set([
    ...Object.keys(endpoint.properties),
    ...(endpoint.parameters ?? []).map((p) =>
      p.name.toLowerCase() === "idempotency-key" ? "idempotency_key" : p.name,
    ),
    ...Object.keys(endpoint.defaults ?? {}),
    "confirm",
    "wait_seconds",
    "task_id",
  ]);
  if (service.endpoints[tool].selector) allowed.add("action");
  for (const name of Object.keys(params))
    if (!allowed.has(name)) throw new Error(`Unsupported parameter: ${name}`);
  const body = {};
  for (const [key, schema] of Object.entries(endpoint.properties)) {
    if (values[key] !== undefined && (values[key] !== "" || endpoint.allow_empty?.includes(key)))
      body[key] = coerce(values[key], schema);
  }
  const queryAction = endpoint.query_actions?.includes(String(values.action));
  if (!queryAction && endpoint.fixed?.async !== false && permits(endpoint.schema, "async", values))
    body.async = true;
  if (permits(endpoint.schema, "stream", values)) body.stream = false;
  if (endpoint.properties.response_format && endpoint.media_response) body.response_format = "url";
  let path = endpoint.path;
  const query = {},
    headers = {};
  for (const p of endpoint.parameters ?? []) {
    const key = p.name.toLowerCase() === "idempotency-key" ? "idempotency_key" : p.name;
    if (values[key] === undefined || values[key] === "") {
      if (p.required) throw new Error(`${key} is required.`);
      continue;
    }
    const value = coerce(values[key], p.schema);
    validate(value, p.schema, key);
    if (p.in === "path") path = path.replace(`{${p.name}}`, encodeURIComponent(String(value)));
    else if (p.in === "query") query[p.name] = value;
    else if (p.in === "header") headers[p.name] = String(value);
  }
  finalizePayload(service.id, body, endpoint);
  validate(body, endpoint.schema, tool);
  if (
    (endpoint.destructive || ["delete", "archive"].includes(String(body.action))) &&
    params.confirm !== true
  )
    throw new Error("Set confirm=true only after approving this deletion/archive.");
  if (
    service.id === "minimax" &&
    body.action === "delete" &&
    (typeof body.id !== "string" || !body.id.trim())
  )
    throw new Error("Provide the specific MiniMax task ID to delete.");
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("{") ||
    new URL(path, BASE).origin !== BASE
  )
    throw new Error("Invalid service endpoint.");
  return {
    method: endpoint.method,
    path,
    body,
    query,
    headers,
    asynchronous: endpoint.asynchronous === true || body.async === true,
    readOnly: endpoint.method === "GET" || endpoint.read_only === true || !!queryAction,
    endpoint,
  };
}
export function normalize(
  body,
  taskId = "",
  retrieved = false,
  synchronous = false,
  allowPartial = false,
  policy = {},
) {
  const envelope = record(body);
  let result = retrieved && "response" in envelope ? envelope.response : body;
  if (typeof result === "string") {
    try {
      result = JSON.parse(result);
    } catch {
      result = {};
    }
  }
  const clean = cleanResult(result),
    obj = record(result);
  const id = String(taskId || envelope.task_id || record(envelope.task).id || "");
  const trace = String(obj.trace_id || envelope.trace_id || "");
  const urls = mediaUrls(clean);
  const imageAvailable = policy.requireImage === true && hasImage(clean);
  const states = [];
  let failed = false;
  function visit(n) {
    if (Array.isArray(n)) {
      n.forEach(visit);
      return;
    }
    const row = record(n);
    if (row.success === false || row.error) failed = true;
    for (const k of ["state", "status"]) if (typeof row[k] === "string") states.push(row[k].toLowerCase());
    for (const k of ["data", "content", "task"]) if (row[k]) visit(row[k]);
  }
  if (!(synchronous && !id)) visit(result);
  else if (obj.error || obj.success === false) failed = true;
  failed ||= states.some((s) => FAILED.has(s));
  const taskRecord =
    retrieved && ("response" in envelope || "created_at" in envelope || "finished_at" in envelope);
  const unfinished =
    policy.requireFinishedAt && taskRecord
      ? !finishedAt(envelope.finished_at)
      : retrieved && "finished_at" in envelope && envelope.finished_at === null;
  const empty = result == null || (retrieved && typeof result === "object" && !Object.keys(result).length);
  const partial =
    allowPartial &&
    failed &&
    (policy.requireImage ? imageAvailable : urls.length > 0) &&
    states.every((s) => COMPLETE.has(s) || FAILED.has(s));
  const done =
    !unfinished &&
    !empty &&
    (partial ||
      (synchronous && !id) ||
      (states.length > 0 && states.every((s) => COMPLETE.has(s))) ||
      (!states.length && (urls.length > 0 || imageAvailable || (retrieved && !!envelope.finished_at))));
  if (failed && !unfinished && !partial)
    throw new Error(`Ace Data Cloud task failed${id ? ` (${id})` : ""}${trace ? `; trace ${trace}` : ""}.`);
  if (done && policy.requireImage && !imageAvailable)
    throw new Error(
      `Ace Data Cloud task completed without an image${id ? ` (${id})` : ""}. Inspect the original task before resubmitting.`,
    );
  if (!done && !id)
    throw new Error(
      `No task ID or completed result; inspect request history before resubmitting${trace ? ` (trace ${trace})` : ""}.`,
    );
  const deliveredUrls = partial && policy.requireImage ? mediaUrls(imageItems(clean)) : urls;
  return {
    status: done ? (partial ? "partial" : "succeeded") : "pending",
    success: done && !partial,
    task_id: id,
    trace_id: trace,
    media_urls: done ? deliveredUrls : [],
    data: done ? cleanResult(obj.data ?? obj.content ?? result) : {},
    result: done ? clean : {},
  };
}
function normalizeAceMusic(body, taskId, retrieved) {
  const row = record(body);
  const payload = retrieved ? record(row.response) : row;
  const state = String(row.state ?? row.status ?? payload.state ?? payload.status ?? "");
  const id = String(taskId || row.task_id || row.id || payload.task_id || "");
  const trace = String(row.trace_id ?? payload.trace_id ?? "");
  if (state === "submission_unknown") {
    return {
      status: state,
      success: false,
      task_id: id,
      trace_id: trace,
      media_urls: [],
      data: {},
      result: {
        state,
        error: {
          code: state,
          message: "Submission could not be confirmed. Contact support with the original task and trace IDs. Do not resubmit.",
        },
      },
    };
  }
  const data = Array.isArray(payload.data) ? payload.data : [];
  const partial = state === "partial_failed";
  if (state === "failed" || (!state && payload.success === false && !id)) {
    throw new Error(`ACE Music task failed (${id || trace || "no ID"}).`);
  }
  const completedLyrics =
    !state && payload.success === true && data.some((item) => typeof record(item).text === "string");
  const done = state === "succeeded" || partial || completedLyrics;
  if (!done && !id)
    throw new Error("ACE Music did not return a task ID. Reconcile the submission before trying again.");
  const delivered = done
    ? data.filter((item) => {
        const track = record(item);
        return !partial || (track.state ?? track.status) === "succeeded";
      })
    : [];
  const reference =
    done &&
    !partial &&
    ["midi", "image", "video"].includes(String(record(payload.data).type)) &&
    typeof record(payload.data).id === "string"
      ? record(payload.data)
      : undefined;
  const urls = delivered
    .map((item) => record(item).audio_url)
    .filter((url) => typeof url === "string" && url.startsWith("https://"));
  return {
    status: partial ? "partial" : done ? "succeeded" : "pending",
    success: done && !partial,
    task_id: id,
    trace_id: trace,
    media_urls: urls,
    data: cleanResult(reference ?? delivered),
    result: done
      ? cleanResult({
          ...payload,
          state,
          data: reference ?? delivered,
        })
      : {
          state,
        },
  };
}
export async function readLimited(response, limit) {
  if (Number(response.headers.get("content-length")) > limit)
    throw new Error("Response exceeds the configured size limit.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Empty response body.");
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.length;
      if (size > limit) throw new Error("Response exceeds the configured size limit.");
      chunks.push(item.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks);
}
export class ServiceClient {
  apiKey;
  fetchFn;
  constructor(apiKey, fetchFn = fetch) {
    this.apiKey = apiKey;
    this.fetchFn = fetchFn;
    if (!apiKey.trim()) throw new Error("Configure an Ace Data Cloud API key.");
  }
  async request(request, signal) {
    const url = new URL(request.path, BASE);
    for (const [k, v] of Object.entries(request.query))
      url.searchParams.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
    const timeout = AbortSignal.timeout(60_000);
    let response;
    try {
      response = await this.fetchFn(url, {
        method: request.method,
        headers: {
          ...request.headers,
          Authorization: `Bearer ${this.apiKey.replace(/^Bearer\s+/i, "").trim()}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: ["GET", "DELETE"].includes(request.method) ? undefined : JSON.stringify(request.body),
        redirect: "error",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch {
      signal?.throwIfAborted();
      throw new Error(
        "Ace Data Cloud request did not return a response. Inspect task/request history before retrying a creation request.",
      );
    }
    if (!response.ok) {
      if (request.path.startsWith("/webextrator/")) {
        let payload;
        try {
          payload = JSON.parse((await readLimited(response, 64 * 1024)).toString("utf8"));
        } catch {
          payload = {};
        }
        let trace = "";
        try {
          trace = originalReference(record(payload).trace_id);
        } catch {}
        throw new Error(
          `WebExtrator HTTP ${response.status} (${safeWebError(payload, `http_${response.status}`)}).${trace ? ` Original trace ID: ${trace}.` : ""} Check the original request before retrying.`,
        );
      }
      await response.body?.cancel();
      throw new Error(`Ace Data Cloud HTTP ${response.status}.`);
    }
    const bytes = await readLimited(response, 8 * 1024 * 1024);
    try {
      return JSON.parse(bytes.toString("utf8"));
    } catch {
      throw new Error("Ace Data Cloud returned invalid JSON.");
    }
  }
  async invoke(service, tool, params, signal) {
    const endpoint = service.endpoints[tool];
    if (!endpoint) throw new Error("Unknown service operation.");
    if (service.id === "webextrator") {
      const request = prepareWebExtrator(endpoint.operation, params);
      const body = await this.request(prepare(service, tool, request.body), signal);
      const result = settleWebExtrator(body, request);
      return {
        status: result.status,
        success: result.status === "succeeded",
        task_id: result.task_id,
        trace_id: result.trace_id,
        media_urls: [],
        data: result,
        result,
      };
    }
    if (service.id === "localization" && endpoint.operation === "localize") {
      const request = prepareLocalization(params);
      const body = await this.request(prepare(service, tool, request.body), signal);
      const localized = restoreLocalization(body, request);
      const data = {
        locale: request.locale,
        localized_content: localized,
      };
      return {
        status: "succeeded",
        success: true,
        task_id: "",
        trace_id: String(record(body).trace_id ?? ""),
        media_urls: [],
        data,
        result: data,
      };
    }
    const settle = (body, id, retrieved, synchronous = false) => {
      if (
        service.id === "acemusic" &&
        !["task_list", "get_asset", "list_assets"].includes(endpoint.operation)
      )
        return normalizeAceMusic(body, id, retrieved);
      const imageService = ["nano-banana", "seedream", "gpt-image"].includes(service.id);
      const type = record(body).type;
      const imageTask = typeof type !== "string" || !type || /^images(?:_(?:generations|edits))?$/.test(type);
      return normalize(body, id, retrieved, synchronous, service.id === "seedream", {
        requireFinishedAt: imageService || service.id === "suno",
        requireImage: imageService && (retrieved ? imageTask : endpoint.media_response === true),
      });
    };
    if (endpoint.operation === "task") {
      const id = params.task_id ?? params.id;
      const trace = endpoint.properties.trace_id ? params.trace_id : undefined;
      if (!(typeof id === "string" && id.trim()) && !(typeof trace === "string" && trace.trim()))
        throw new Error("A task ID or supported trace ID is required.");
      const wait = Number(params.wait_seconds ?? 0);
      if (!Number.isInteger(wait) || wait < 0 || wait > 240)
        throw new Error("wait_seconds must be between 0 and 240.");
      const end = Date.now() + wait * 1000;
      for (;;) {
        signal?.throwIfAborted();
        const request = prepare(service, tool, {
          ...params,
          action: "retrieve",
          ...(id
            ? {
                id,
              }
            : {}),
          ...(trace
            ? {
                trace_id: trace,
              }
            : {}),
        });
        const body = await this.request(request, signal);
        const row = record(body);
        const returnedId = typeof row.id === "string" ? row.id : row.task_id;
        if (
          typeof id === "string" &&
          typeof returnedId === "string" &&
          taskReference(id) !== taskReference(returnedId)
        )
          throw new Error(
            "Task response does not match the requested ID. Query the original task again; do not submit new generation requests.",
          );
        if (
          typeof trace === "string" &&
          typeof row.trace_id === "string" &&
          taskReference(trace) !== taskReference(row.trace_id)
        )
          throw new Error(
            "Task response does not match the requested trace ID. Query the original task again; do not submit new generation requests.",
          );
        const result = settle(body, String(id || record(body).id || ""), true);
        if (result.status !== "pending" || Date.now() >= end) return result;
        await delay(Math.min(5000, end - Date.now()), signal);
      }
    }
    const req = prepare(service, tool, params);
    let expectedBatch;
    if (endpoint.operation === "batch") {
      const kinds = ["ids", "trace_ids"].filter(
        (kind) => Array.isArray(req.body[kind]) && req.body[kind].length,
      );
      if (kinds.length === 1 && Object.keys(req.body).every((key) => key === "action" || key === kinds[0])) {
        const refs = req.body[kinds[0]].map(taskReference);
        if (refs.some((ref) => !ref.trim())) throw new Error("Each task ID must be nonempty.");
        if (new Set(refs).size !== refs.length)
          throw new Error("Duplicate task IDs are not supported for batch retrieval.");
        expectedBatch = {
          kind: kinds[0],
          refs,
        };
      }
    }
    const body = await this.request(req, signal);
    if (service.id === "shorturl") {
      const response = record(body);
      let url;
      try {
        if (response.success !== true) throw new Error("Unsuccessful response");
        url = webUrl(record(response.data).url);
      } catch {
        throw new Error(
          "Ace Data Cloud did not return a valid short link. Check request history before retrying.",
        );
      }
      return {
        status: "succeeded",
        success: true,
        task_id: "",
        trace_id: String(response.trace_id ?? ""),
        media_urls: [],
        data: {
          url,
        },
        result: {
          success: true,
          data: {
            url,
          },
        },
      };
    }
    if (endpoint.operation === "batch") {
      const obj = record(body);
      const items = Array.isArray(body) ? body : (obj.items ?? obj.tasks ?? obj.data);
      if (!Array.isArray(items)) throw new Error("Invalid task batch response.");
      if (expectedBatch) {
        const received = new Set(
          items.map((item) => {
            const row = record(item),
              task = record(row.task);
            return taskReference(
              expectedBatch.kind === "ids"
                ? (row.id ?? row.task_id ?? task.id)
                : (row.trace_id ?? task.trace_id ?? record(row.response).trace_id),
            );
          }),
        );
        if (expectedBatch.refs.some((ref) => !received.has(ref)))
          throw new Error(
            "Batch response omitted requested task IDs. Query the same tasks individually; do not submit new generation requests.",
          );
        if ([...received].some((ref) => !ref || !expectedBatch.refs.includes(ref)))
          throw new Error(
            "Batch response contained an unexpected task ID. Query the original tasks individually.",
          );
      }
      const results = items.map((item) => {
        const id = String(record(item).id ?? record(item).task_id ?? "");
        try {
          return settle(item, id, true);
        } catch {
          return {
            status: "failed",
            success: false,
            task_id: id,
            trace_id: "",
            media_urls: [],
            data: {},
            result: {},
          };
        }
      });
      const status = results.some((r) => r.status === "submission_unknown")
        ? "submission_unknown"
        : results.some((r) => r.status === "pending")
          ? "pending"
          : results.some((r) => r.status === "failed")
            ? "failed"
            : results.some((r) => r.status === "partial")
              ? "partial"
              : "succeeded";
      return {
        status,
        success: status === "succeeded",
        task_id: "",
        trace_id: "",
        media_urls: results.flatMap((r) => r.media_urls),
        data: results,
        result: {
          items: results,
        },
      };
    }
    return settle(body, "", false, !req.asynchronous);
  }
  async complete(service, tool, params, timeoutMs = 600_000) {
    const signal = AbortSignal.timeout(timeoutMs);
    let result = await this.invoke(service, tool, params, signal);
    const task = Object.keys(service.endpoints).find((k) => service.endpoints[k].operation === "task");
    while (result.status === "pending") {
      if (!task || !result.task_id)
        throw new Error("Pending generation has no supported task retrieval contract.");
      try {
        await delay(3000, signal);
        result = await this.invoke(
          service,
          task,
          {
            task_id: result.task_id,
          },
          signal,
        );
      } catch (error) {
        if (signal.aborted)
          throw new Error(
            `Generation is still pending: ${service.id} task ${result.task_id}. Retrieve this task; do not submit again.`,
          );
        const detail = error instanceof Error ? error.message : "Task lookup failed.";
        throw new Error(
          `Could not check ${service.id} task ${result.task_id}: ${detail} Retrieve this task; do not submit again.`,
          {
            cause: error,
          },
        );
      }
    }
    if (result.status === "submission_unknown") {
      const refs = [result.task_id && `task ${result.task_id}`, result.trace_id && `trace ${result.trace_id}`]
        .filter(Boolean).join(", ");
      throw new Error(`ACE Music submission_unknown${refs ? ` (${refs})` : ""}. Contact support; do not resubmit.`);
    }
    return result;
  }
}
async function delay(ms, signal) {
  signal?.throwIfAborted();
  await new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal?.addEventListener("abort", stop, {
      once: true,
    });
  });
}
