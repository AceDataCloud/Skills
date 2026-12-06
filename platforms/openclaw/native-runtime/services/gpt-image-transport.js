export const gptImageNanoEditFetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.pathname !== "/openai/images/edits" || typeof init?.body !== "string") return fetch(input, init);
  const body = JSON.parse(init.body);
  const images = Array.isArray(body.image) ? body.image : [body.image];
  if (
    !String(body.model).startsWith("nano-banana") ||
    !images.some((image) => typeof image === "string" && image.startsWith("data:"))
  )
    return fetch(input, init);
  const form = new FormData();
  for (const [name, value] of Object.entries(body)) {
    if (name !== "image")
      form.append(name, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  for (const [index, image] of images.entries()) {
    if (typeof image !== "string") throw new Error("An image reference must be a URL or image data URL.");
    if (!image.startsWith("data:")) {
      form.append("image", image);
      continue;
    }
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
    if (!match) throw new Error("Input images must be PNG/JPEG/WebP data URLs.");
    const bytes = Uint8Array.from(Buffer.from(match[2], "base64"));
    if (!bytes.length) throw new Error("Input images must not be empty.");
    form.append(
      "image",
      new Blob([bytes], {
        type: match[1],
      }),
      `image-${index}.${match[1].slice(6)}`,
    );
  }
  const headers = new Headers(init.headers);
  headers.delete("content-type");
  return fetch(input, {
    ...init,
    headers,
    body: form,
  });
};
