import { isIP } from "node:net";
const REFERENCE = /^[A-Za-z0-9._:-]{1,256}$/;
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const RESTRICTED = new Set([
  "localhost",
  "local",
  "localdomain",
  "lan",
  "internal",
  "test",
  "invalid",
  "example",
  "onion",
]);
const ERRORS = new Set([
  "antibot_blocked",
  "api_error",
  "bad_request",
  "blocked_url",
  "browser_unavailable",
  "dns_error",
  "invalid_url",
  "invalid_token",
  "no_content",
  "rate_limited",
  "ssrf_blocked",
  "timeout",
  "too_many_requests",
  "unauthorized",
  "unsupported_url",
  "upstream_blocked",
  "upstream_error",
]);
const record = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
export function publicWebUrl(value) {
  const message = "Enter a public HTTP or HTTPS webpage URL using a DNS hostname without credentials.";
  if (typeof value !== "string") throw new Error(message);
  const url = value.trim();
  const authority = /^https?:\/\/([^/?#]*)/i.exec(url)?.[1];
  if (!authority || authority.includes("@") || url.length > 4096 || /[\s\x00-\x1f\x7f\\]/.test(url))
    throw new Error(message);
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(message);
  }
  let host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1);
  const labels = host.split(".");
  const last = labels.at(-1) ?? "";
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.port === "0" ||
    isIP(host) !== 0 ||
    labels.length < 2 ||
    host.length > 253 ||
    !labels.every((label) => LABEL.test(label)) ||
    RESTRICTED.has(last) ||
    host === "home.arpa" ||
    host.endsWith(".home.arpa") ||
    /^\d+$/.test(last) ||
    /^0x[0-9a-f]+$/.test(last)
  )
    throw new Error(message);
  return url;
}
export function originalReference(value) {
  if (typeof value !== "string" || !REFERENCE.test(value.trim()))
    throw new Error("Enter the original task ID or trace ID.");
  return value.trim();
}
export function safeWebError(value, fallback) {
  const code = record(record(value).error).code;
  return typeof code === "string" && ERRORS.has(code) ? code : fallback;
}
export function prepareWebExtrator(operation, params) {
  const lookup = operation === "web_task";
  const allowed = lookup
    ? ["lookup", "reference"]
    : operation === "web_extract"
      ? ["url", "content_type", "confirm"]
      : ["url", "confirm"];
  for (const key of Object.keys(params))
    if (!allowed.includes(key)) throw new Error(`Unsupported parameter: ${key}`);
  if (lookup) {
    if (params.lookup !== "id" && params.lookup !== "trace_id")
      throw new Error("Choose the original task ID or trace ID.");
    const ref = originalReference(params.reference);
    return {
      body: {
        [params.lookup]: ref,
      },
      lookup: params.lookup,
      reference: ref,
    };
  }
  if (operation !== "web_extract" && operation !== "web_render")
    throw new Error("Unsupported WebExtrator operation.");
  if (params.confirm !== true)
    throw new Error("Set confirm=true only when the user requested this webpage operation.");
  const url = publicWebUrl(params.url);
  if (operation === "web_render")
    return {
      body: {
        url,
      },
      kind: "render",
    };
  const type = params.content_type ?? "general";
  if (!["general", "article", "product"].includes(String(type)))
    throw new Error("Choose a supported extraction type.");
  return {
    body: {
      url,
      expected_type: type,
    },
    kind: "extract",
  };
}
function blank(status, task = "", trace = "", kind = "") {
  return {
    status,
    task_id: task,
    trace_id: trace,
    kind,
    source_url: "",
    final_url: "",
    title: "",
    description: "",
    content_type: "",
    markdown: "",
    extracted_text: "",
    rendered_text: "",
    rendered_html: "",
    page_http_status: 0,
    challenge_resolved: false,
    extraction_quality: "",
    structured: {},
    truncated: false,
    error_code: "",
  };
}
function page(result, value) {
  const data = record(value);
  if (data.kind !== result.kind)
    throw new Error("The page result did not match the original operation. Check the original task.");
  result.source_url = publicWebUrl(data.url);
  result.final_url = publicWebUrl(data.finalUrl || data.url);
  if (data.blocked === true)
    return {
      ...result,
      status: "failed",
      error_code: "antibot_blocked",
    };
  const signals = record(data.rawSignals);
  const pageStatus = typeof data.status === "number" ? data.status : signals.pageStatus;
  result.challenge_resolved = data.challengeResolved === true;
  if (
    typeof pageStatus === "number" &&
    Number.isInteger(pageStatus) &&
    pageStatus >= 100 &&
    pageStatus <= 599
  ) {
    result.page_http_status = pageStatus;
    if (pageStatus >= 400 && !result.challenge_resolved)
      return {
        ...result,
        status: "failed",
        error_code: "page_http_error",
      };
  }
  const fields = [
    ["title", "title", 512],
    ["description", "description", 2048],
  ];
  if (result.kind === "extract") {
    if (
      typeof signals.quality === "string" &&
      ["ok", "low", "empty", "unsupported"].includes(signals.quality)
    )
      result.extraction_quality = signals.quality;
    if (result.extraction_quality === "empty" || result.extraction_quality === "unsupported")
      return {
        ...result,
        status: "failed",
        error_code: result.extraction_quality === "empty" ? "empty_page" : "unsupported_content",
      };
    fields.push(
      ["content_type", "contentType", 32],
      ["markdown", "markdown", 20000],
      ["extracted_text", "text", 20000],
    );
    const structured = record(data.structured);
    const encoded = JSON.stringify(structured);
    if (encoded.length <= 20000) result.structured = structured;
    else result.truncated = true;
    if (
      !Object.keys(result.structured).length &&
      ![data.markdown, data.text].some((field) => typeof field === "string" && field.trim())
    )
      return {
        ...result,
        status: "failed",
        error_code: result.truncated ? "content_too_large" : "empty_page",
      };
  } else {
    fields.push(["rendered_text", "text", 20000], ["rendered_html", "html", 20000]);
    if (![data.text, data.html].some((field) => typeof field === "string" && field.trim()))
      return {
        ...result,
        status: "failed",
        error_code: "empty_page",
      };
    if (data.partial === true) result.status = "partial";
  }
  for (const [key, source, maximum] of fields) {
    const value = data[source];
    if (typeof value !== "string") continue;
    const characters = Array.from(value);
    result[key] = characters.slice(0, maximum).join("");
    result.truncated ||= characters.length > maximum;
  }
  return result;
}
export function settleWebExtrator(value, request) {
  const envelope = record(value);
  if (request.kind) {
    if (envelope.success !== true) {
      let trace = "";
      try {
        trace = originalReference(envelope.trace_id);
      } catch {}
      throw new Error(
        `WebExtrator did not confirm the original request (${safeWebError(envelope, "api_error")}).${trace ? ` Original trace ID: ${trace}.` : ""} Check request history before retrying.`,
      );
    }
    const task = originalReference(envelope.task_id),
      trace = originalReference(envelope.trace_id);
    if (envelope.data == null) return blank("pending", task, trace, request.kind);
    return page(blank("succeeded", task, trace, request.kind), envelope.data);
  }
  const raw = "task" in envelope ? envelope.task : envelope;
  if (raw == null || (typeof raw === "object" && !Array.isArray(raw) && !Object.keys(raw).length))
    return blank("unresolved");
  const taskRecord = record(raw);
  const task = originalReference(taskRecord.id),
    trace = originalReference(taskRecord.trace_id);
  const kind = taskRecord.type;
  if (
    (request.lookup === "id" ? task : trace) !== request.reference ||
    (kind !== "extract" && kind !== "render")
  )
    throw new Error("The response did not match the requested original task.");
  if (
    taskRecord.response == null ||
    (typeof taskRecord.response === "object" &&
      !Array.isArray(taskRecord.response) &&
      !Object.keys(taskRecord.response).length)
  ) {
    if (taskRecord.finished_at) throw new Error("The original task ended without a usable result.");
    return blank("pending", task, trace, kind);
  }
  if (typeof taskRecord.response !== "object" || Array.isArray(taskRecord.response))
    throw new Error("WebExtrator returned an invalid original task result.");
  const response = record(taskRecord.response);
  const nested = record(response.data);
  const envelopes = response.success === true && "success" in nested ? [response, nested] : [response];
  for (const item of envelopes) {
    if (("task_id" in item && item.task_id !== task) || ("trace_id" in item && item.trace_id !== trace))
      throw new Error("The terminal response did not match the original task.");
  }
  const terminal = envelopes.at(-1);
  if (terminal.success === false)
    return {
      ...blank("failed", task, trace, kind),
      error_code: safeWebError(terminal, "task_failed"),
    };
  return page(blank("succeeded", task, trace, kind), terminal.success === true ? terminal.data : terminal);
}
