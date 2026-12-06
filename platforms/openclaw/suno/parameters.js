function required(body, fields) {
  if (fields.some((k) => body[k] === undefined || body[k] === "" || body[k] === null))
    throw new Error(`Required inputs: ${fields.join(", ")}`);
}
export function validateInput(body, endpoint) {
  if (endpoint.path === "/suno/audios") {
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
}
