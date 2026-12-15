export function webUrl(value) {
  if (typeof value !== "string")
    throw new Error("Enter an absolute HTTP or HTTPS URL without embedded credentials.");
  const url = value.trim();
  const authority = /^https?:\/\/([^/?#]*)/i.exec(url)?.[1];
  if (!authority || authority.includes("@") || /[\s\x00-\x1f\x7f\\]/.test(url)) {
    throw new Error("Enter an absolute HTTP or HTTPS URL without embedded credentials.");
  }
  try {
    const parsed = new URL(url);
    if (
      !["http:", "https:"].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password ||
      parsed.port === "0"
    ) {
      throw new Error("Invalid web URL");
    }
  } catch {
    throw new Error("Enter an absolute HTTP or HTTPS URL without embedded credentials.");
  }
  return url;
}
function required(body, fields) {
  if (fields.some((k) => body[k] === undefined || body[k] === "" || body[k] === null))
    throw new Error(`Required inputs: ${fields.join(", ")}`);
}
export function isWanMediaModel(model) {
  return model === "wan2.6-r2v-flash" || (typeof model === "string" && model.startsWith("wan2.7-"));
}
export function adaptParameters(service, params, endpoint) {
  const p = {
    ...params,
  };
  if (service === "wan" && isWanMediaModel(p.model)) {
    // Suppress the legacy tool defaults, not explicit durations (including 0 for editing).
    p.action = undefined;
    p.duration = params.duration;
  }
  if (service === "gpt-image") {
    if (p.count !== undefined) {
      p.n = p.count;
      delete p.count;
    }
    if (p.image_urls !== undefined) {
      const images = p.image_urls;
      p.image =
        typeof images === "string" && !images.startsWith("data:")
          ? images.trim().startsWith("[")
            ? JSON.parse(images)
            : images.split("\n").filter(Boolean)
          : images;
      delete p.image_urls;
    }
  }
  if (service === "fish-audio" && endpoint.method === "GET" && endpoint.path === "/fish/model") {
    if (p.query !== undefined) {
      p.title = p.query;
      delete p.query;
    }
    if (p.limit !== undefined) {
      p.page_size = p.limit;
      delete p.limit;
    }
  }
  if (service === "seedream") {
    if (p.image_urls !== undefined && p.image === undefined) {
      p.image = p.image_urls;
      delete p.image_urls;
    }
    if (p.max_images !== undefined) {
      p.sequential_image_generation_options = {
        max_images: p.max_images,
      };
      delete p.max_images;
    }
    if (p.optimize_prompt_mode) {
      p.optimize_prompt_options = {
        mode: p.optimize_prompt_mode,
      };
      delete p.optimize_prompt_mode;
    }
    if (p.web_search) {
      p.tools = [
        {
          type: "web_search",
        },
      ];
      delete p.web_search;
    }
  }
  if (service === "happyhorse" && endpoint.path.endsWith("/videos") && !p.model) {
    const models = {
      generate: "happyhorse-1.1-t2v",
      image_to_video: "happyhorse-1.1-i2v",
      reference_to_video: "happyhorse-1.1-r2v",
      video_edit: "happyhorse-1.0-video-edit",
    };
    p.model = models[String(p.action ?? "generate")];
  }
  if (service === "seedance" && endpoint.path.endsWith("/videos")) {
    if (p.camera_fixed !== undefined) {
      p.camerafixed = p.camera_fixed;
      delete p.camera_fixed;
    }
    if (p.image_url && !p.first_frame_url) {
      p.first_frame_url = p.image_url;
      delete p.image_url;
    }
    const helpers = [
      "prompt",
      "first_frame_url",
      "last_frame_url",
      "reference_image_urls",
      "reference_audio_urls",
      "reference_video_urls",
    ];
    if (p.content && helpers.some((k) => p[k]))
      throw new Error("Use content or prompt/reference shortcuts, not both.");
    if (!p.content) {
      const content = [];
      if (p.prompt)
        content.push({
          type: "text",
          text: p.prompt,
        });
      for (const [key, type, role, many] of [
        ["first_frame_url", "image_url", "first_frame", false],
        ["last_frame_url", "image_url", "last_frame", false],
        ["reference_image_urls", "image_url", "reference_image", true],
        ["reference_audio_urls", "audio_url", "reference_audio", true],
        ["reference_video_urls", "video_url", "reference_video", true],
      ]) {
        if (!p[key]) continue;
        let urls = p[key];
        if (many && typeof urls === "string")
          urls = urls.trim().startsWith("[") ? JSON.parse(urls) : urls.split("\n").filter(Boolean);
        if (many && !Array.isArray(urls)) throw new Error(`${key} must be an array.`);
        for (const url of many ? urls : [urls])
          content.push({
            type,
            role,
            [type]: {
              url,
            },
          });
      }
      if (!content.length) throw new Error("A prompt or reference content is required.");
      p.content = content;
    }
    for (const k of helpers) delete p[k];
    if (p.frames !== undefined) delete p.duration;
  }
  return p;
}
function validateWanMedia(body) {
  const { model, media = [], duration } = body;
  if (!Array.isArray(media)) return; // The endpoint schema rejects non-arrays.
  const count = (role) => media.filter((item) => item?.type === role).length;
  const references = count("reference_image") + count("reference_video");
  if (model === "wan2.7-i2v" && (
    count("first_frame") + count("first_clip") !== 1 || count("last_frame") > 1 ||
    count("driving_audio") > 1 || (count("first_clip") && count("driving_audio"))
  )) throw new Error("Provide one first_frame or first_clip, at most one last_frame, and driving_audio only with first_frame.");
  if (model === "wan2.7-r2v" && (
    references < 1 || references > 5 || count("first_frame") > 1 ||
    (count("reference_video") && duration > 10)
  )) throw new Error("Provide 1–5 references, at most one first_frame, and 2–10 seconds when a reference video is used.");
  if (model === "wan2.6-r2v-flash" && count("reference_video") > 3)
    throw new Error("Wan Reference Flash allows at most three reference videos.");
  if (model === "wan2.7-videoedit" && count("video") !== 1)
    throw new Error("Wan video editing requires exactly one source video.");
}
export function finalizePayload(service, body, endpoint) {
  if (service === "wan" && isWanMediaModel(body.model)) validateWanMedia(body);
  if (service === "shorturl") body.content = webUrl(body.content);
  if (service === "fish-audio" && endpoint.path === "/fish/tts" && body.references !== undefined) {
    if (body.reference_id) throw new Error("Use either reference_id or one reference recording, not both.");
    const references = body.references;
    if (Array.isArray(references))
      for (const reference of references) {
        const audio = reference && typeof reference === "object" ? reference.audio : undefined;
        try {
          if (typeof audio !== "string" || new URL(audio).protocol !== "https:") throw new Error();
        } catch {
          throw new Error("A reference recording must be an HTTPS URL.");
        }
      }
  }
  if (["nano-banana", "gpt-image"].includes(service) && endpoint.operation === "edit")
    required(body, [service === "nano-banana" ? "image_urls" : "image"]);
  if (
    service === "nano-banana" &&
    endpoint.path === "/nano-banana/images" &&
    ["nano-banana", "nano-banana:official", "nano-banana-2-lite", "nano-banana-2-lite:official"].includes(
      String(body.model),
    ) &&
    body.resolution !== "1K"
  )
    throw new Error("This Nano Banana model supports 1K only; select 1K or an explicitly supported model.");
  if (service === "nano-banana" && endpoint.path === "/nano-banana/images") {
    if (body.model !== "nano-banana-3") {
      if (body.resolution === "8K" || body.background !== undefined || body.layers === true)
        throw new Error("8K, background and layers are supported only by nano-banana-3.");
    }
    if (body.layers === true) {
      if (body.count !== 1) throw new Error("Nano Banana layers requires count=1.");
      if (body.background === "transparent")
        throw new Error("Nano Banana layers requires an omitted, auto or opaque background.");
    }
  }
  if (service === "flux" && endpoint.path.endsWith("/images")) {
    if (endpoint.operation === "edit") {
      required(body, ["image_url"]);
      if (!["flux-kontext-pro", "flux-kontext-max"].includes(String(body.model)))
        throw new Error("Editing requires a Kontext model.");
    }
    if (
      String(body.model).startsWith("flux-kontext") &&
      !["21:9", "16:9", "4:3", "3:2", "1:1", "2:3", "3:4", "9:16", "9:21"].includes(String(body.size))
    )
      throw new Error("Kontext size must be an aspect ratio.");
  }
  if (service === "seedance" && body.frames !== undefined) delete body.duration;
  if (service === "seedream" && endpoint.path.endsWith("/images")) {
    const decompose = body.layer_decomposition === true;
    if (endpoint.operation === "edit" || decompose) required(body, ["image"]);
    if (!decompose) required(body, ["prompt"]);
    const images = Array.isArray(body.image) ? body.image : body.image ? [body.image] : [];
    if (
      [
        "doubao-seedream-5-0-pro-260628",
        "doubao-seedream-5-5-261028",
        "doubao-seedream-5-0-flash-260915",
      ].includes(String(body.model))
    ) {
      delete body.stream;
      if (decompose && images.length !== 1)
        throw new Error("Layer decomposition requires exactly one reference image.");
    }
    if (
      body.sequential_image_generation === "auto" &&
      body.sequential_image_generation_options &&
      typeof body.sequential_image_generation_options === "object"
    ) {
      const count = body.sequential_image_generation_options.max_images;
      if (typeof count === "number" && images.length + count > 15)
        throw new Error("Reference and generated images together cannot exceed 15.");
    }
    if (body.background === "transparent") {
      if (
        ["doubao-seedream-5-0-pro-260628", "doubao-seedream-5-0-flash-260915"].includes(String(body.model)) &&
        !images.length
      )
        throw new Error("Transparent Pro or Flash output requires a transparent reference image.");
      body.output_format = "png";
    }
  }
  if (service === "happyhorse" && endpoint.path.endsWith("/videos")) {
    const action = String(body.action ?? "generate");
    const modes = {
      generate: ["t2v", ["prompt"]],
      image_to_video: ["i2v", ["image_url"]],
      reference_to_video: ["r2v", ["prompt", "image_urls"]],
      video_edit: ["video-edit", ["prompt", "video_url"]],
    };
    const mode = modes[action];
    if (!mode || !String(body.model).endsWith(mode[0]))
      throw new Error("Select a Happy Horse model matching the action.");
    required(body, mode[1]);
    if (["image_to_video", "video_edit"].includes(action)) delete body.ratio;
    if (action === "video_edit") delete body.duration;
  }
  if (service === "kling" && endpoint.path === "/kling/videos") {
    if (body.action === "text2video") required(body, ["prompt"]);
    if (body.action === "image2video" && !body.start_image_url && !body.image_list)
      throw new Error("Image-to-video requires a first frame or image list.");
    if (body.action === "extend") required(body, ["video_id"]);
  }
  if (service === "minimax" && body.resolution === "480P")
    throw new Error("MiniMax H3 supports 768P and 2K.");
  if (service === "minimax" && endpoint.path === "/minimax/videos" && Array.isArray(body.content)) {
    const items = body.content.filter((item) => !!item && typeof item === "object" && !Array.isArray(item));
    const hasFrame = items.some(
      (item) => item.type === "image_url" && ["first_frame", "last_frame"].includes(String(item.role ?? "")),
    );
    const hasReference = items.some((item) =>
      ["reference_image", "reference_video", "reference_audio"].includes(String(item.role ?? "")),
    );
    if (hasFrame && hasReference)
      throw new Error("MiniMax frame images cannot be mixed with reference media.");
    const hasMedia = items.some((item) =>
      ["image_url", "video_url", "audio_url"].includes(String(item.type ?? "")),
    );
    if (!hasMedia && body.ratio === "adaptive")
      throw new Error("MiniMax text-to-video cannot use an adaptive ratio.");
  }
  if (service === "suno" && endpoint.path === "/suno/audios") {
    const action = String(body.action ?? "generate");
    if (action === "generate") {
      if (body.custom && !body.instrumental && !body.lyric && !body.lyric_prompt)
        throw new Error("Custom vocal music requires lyrics or a lyric prompt.");
      if (!body.custom) required(body, ["prompt"]);
    }
    const needs = {
      extend: ["audio_id", "continue_at"],
      upload_extend: ["audio_id", "continue_at"],
      cover: ["audio_id"],
      concat: ["audio_id"],
      upload_cover: ["audio_id"],
      artist_consistency: ["persona_id"],
      artist_consistency_vox: ["persona_id"],
      remaster: ["audio_id"],
      stems: ["audio_id"],
      all_stems: ["audio_id"],
      add_stem: ["audio_id"],
      extract_stem: ["audio_id"],
      mashup: ["mashup_audio_ids"],
      sounds: ["sound"],
      adjust_speed: ["audio_id", "speed_multiplier"],
    };
    required(body, needs[action] ?? []);
    for (const prefix of ["replace_section", "underpainting", "overpainting", "samples"]) {
      if (action === prefix) required(body, ["audio_id", `${prefix}_start`, `${prefix}_end`]);
      if (
        body[`${prefix}_start`] !== undefined &&
        body[`${prefix}_end`] !== undefined &&
        Number(body[`${prefix}_end`]) <= Number(body[`${prefix}_start`])
      )
        throw new Error(`${prefix}_end must exceed its start.`);
    }
  }
  return body;
}
