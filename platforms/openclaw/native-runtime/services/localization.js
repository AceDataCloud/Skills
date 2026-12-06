const LOCALES = [
  "en",
  "de",
  "pt",
  "es",
  "fr",
  "zh-CN",
  "zh-TW",
  "it",
  "ko",
  "ja",
  "ru",
  "pl",
  "fi",
  "sv",
  "el",
  "uk",
  "ar",
  "sr",
];
const PLACEHOLDERS =
  /\{\{\s*[\p{L}\p{N}_.-]+\s*\}\}|[$%]?\{[\p{L}\p{N}_.-]+\}|%%|%(?:\([\p{L}\p{N}_.-]+\)|\d+\$)?[sdifoxXc]/gu;
const INVALID_UNICODE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
function validString(value) {
  if (INVALID_UNICODE.test(value)) throw new Error("Content must contain valid Unicode.");
}
function placeholderSignature(value) {
  const tokens = value.match(PLACEHOLDERS) ?? [];
  const sequential = tokens.filter((token) => /^%[sdifoxXc]$/.test(token));
  const named = tokens.filter((token) => !/^%[sdifoxXc]$/.test(token)).sort();
  return JSON.stringify([sequential, named]);
}
function cloneJson(value, seen = new Set()) {
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    validString(value);
    return value;
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (!value || typeof value !== "object" || seen.has(value))
    throw new Error("JSON content must contain finite, acyclic JSON values.");
  seen.add(value);
  let result;
  if (Array.isArray(value)) result = value.map((item) => cloneJson(item, seen));
  else {
    const object = Object.create(null);
    for (const [key, item] of Object.entries(value)) {
      validString(key);
      object[key] = cloneJson(item, seen);
    }
    result = object;
  }
  seen.delete(value);
  return result;
}
export function prepareLocalization(params) {
  for (const key of Object.keys(params))
    if (!["content", "format", "locale", "model", "confirm"].includes(key))
      throw new Error(`Unsupported parameter: ${key}`);
  if (params.confirm !== true)
    throw new Error("Set confirm=true only when the user requested this translation.");
  if (typeof params.locale !== "string" || !LOCALES.includes(params.locale))
    throw new Error("Choose a supported target locale.");
  const model = params.model ?? "gpt-3.5";
  if (!["gpt-3.5", "gpt-4"].includes(String(model)))
    throw new Error("Choose a supported localization model.");
  if (params.format !== "text" && params.format !== "json") throw new Error("Choose text or JSON format.");
  const format = params.format;
  const messages = Object.create(null);
  const locations = [];
  let root;
  if (format === "text") {
    if (typeof params.content !== "string" || !params.content.trim())
      throw new Error("Provide non-empty text.");
    validString(params.content);
    if (Buffer.byteLength(params.content, "utf8") > 4096)
      throw new Error("Content exceeds 4096 UTF-8 bytes.");
    messages["/text"] = params.content;
  } else {
    if (!params.content || typeof params.content !== "object")
      throw new Error("JSON format requires an object or array.");
    root = cloneJson(params.content);
    if (Buffer.byteLength(JSON.stringify(root), "utf8") > 4096)
      throw new Error("Content exceeds 4096 UTF-8 bytes.");
    const visit = (parent, path) => {
      for (const [key, value] of Object.entries(parent)) {
        const pointer = `${path}/${key.replace(/~/g, "~0").replace(/\//g, "~1")}`;
        if (typeof value === "string" && value.trim()) {
          messages[pointer] = value;
          locations.push({
            parent,
            key: Array.isArray(parent) ? Number(key) : key,
            path: pointer,
          });
        } else if (value && typeof value === "object") visit(value, pointer);
      }
    };
    visit(root, "");
  }
  if (!Object.keys(messages).length) throw new Error("Provide at least one non-empty string to translate.");
  for (const [path, message] of Object.entries(messages)) {
    if (Buffer.byteLength(JSON.stringify([path, message]), "utf8") > 1024)
      throw new Error("Each message and path must fit 1024 UTF-8 bytes.");
  }
  return {
    body: {
      input: messages,
      locale: params.locale,
      extension: "json",
      model,
    },
    locale: params.locale,
    messages,
    root,
    locations,
    format,
  };
}
export function restoreLocalization(response, request) {
  const envelope = response && typeof response === "object" && !Array.isArray(response) ? response : {};
  const output =
    envelope.data && typeof envelope.data === "object" && !Array.isArray(envelope.data) ? envelope.data : {};
  if (
    envelope.success === false ||
    envelope.error ||
    envelope.locale !== request.locale ||
    JSON.stringify(Object.keys(output).sort()) !== JSON.stringify(Object.keys(request.messages).sort())
  ) {
    throw new Error(
      "Translation response did not match the requested locale or message paths. Check request history before retrying.",
    );
  }
  for (const [path, original] of Object.entries(request.messages)) {
    const translated = output[path];
    if (typeof translated !== "string" || !translated.trim())
      throw new Error("Translation response omitted a text value. Check request history before retrying.");
    validString(translated);
    if (placeholderSignature(translated) !== placeholderSignature(original))
      throw new Error("Translation changed a supported placeholder. Check request history before retrying.");
  }
  if (request.format === "text") return output["/text"];
  for (const { parent, key, path } of request.locations) {
    if (Array.isArray(parent)) parent[key] = output[path];
    else parent[key] = output[path];
  }
  return request.root;
}
