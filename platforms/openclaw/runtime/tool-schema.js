export function toolSchema(endpoint) {
  const properties = {};
  const required = [];
  for (const input of endpoint.tool?.input ?? []) {
    // Accept native structured tool input, retaining Dify convenience parameters.
    properties[input.name] = endpoint.properties[input.name] ?? input.schema;
    if (input.required && !(input.name in (endpoint.defaults ?? {}))) required.push(input.name);
  }
  for (const [name, schema] of Object.entries(endpoint.properties)) {
    if (!(name in (endpoint.fixed ?? {})) && !["async", "stream", "callback_url"].includes(name))
      properties[name] ??= schema;
  }
  for (const p of endpoint.parameters ?? []) {
    const key = p.name.toLowerCase() === "idempotency-key" ? "idempotency_key" : p.name;
    properties[key] ??= p.schema;
    if (p.required && !required.includes(key)) required.push(key);
  }
  return {
    type: "object",
    properties,
    ...(required.length ? { required } : {}),
    additionalProperties: false,
  };
}
