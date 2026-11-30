#!/usr/bin/env python3
"""Build standalone native AnythingLLM media Skill folders."""

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "platforms" / "anythingllm"
TASK_ID = "00000000-0000-4000-8000-000000000001"
TOKEN_URL = "https://platform.acedata.cloud/console/applications?utm_source=anythingllm&utm_medium=referral&utm_campaign=evergreen"


def manifest(spec):
    name = spec["name"]
    operations = ", ".join(["lookup", *spec["operations"]])
    return {
        "schema": "skill-1.0.0", "active": False, "imported": True,
        "hubId": "acedatacloud-" + spec["id"], "name": name, "version": "0.1.0",
        "description": f"Look up an existing {name} task, or run an explicitly confirmed product operation.",
        "author": "Ace Data Cloud", "author_url": "https://github.com/AceDataCloud", "license": "Apache-2.0",
        "setup_args": {
            "ACEDATACLOUD_API_TOKEN": {"type": "string", "required": True, "input": {
                "type": "password", "hint": f"Use a raw Ace Data Cloud service key with {name} access."
            }}
        },
        "examples": [{"prompt": f"Check the existing {name} task {TASK_ID}.", "call": json.dumps({
            "operation": "lookup", "task_id": TASK_ID, "request_json": "{}", "confirm_paid": False
        })}],
        "entrypoint": {"file": "handler.js", "params": {
            "operation": {"type": "string", "description": f"Choose one of: {operations}."},
            "task_id": {"type": "string", "description": "Original task ID for lookup. Use an empty string for other operations."},
            "request_json": {"type": "string", "description": "JSON object of the selected operation's documented fields. Use {} for lookup."},
            "confirm_paid": {"type": "boolean", "description": "Set true only when the user explicitly authorizes this paid operation."},
        }},
    }


def readme(spec):
    name = spec["name"]
    rows = [f"| `lookup` | `{spec['tasks']}` | Read the saved original task ID |"]
    for action, operation in spec["operations"].items():
        effect = "Paid request requiring confirmation" if operation.get("paid") else "Read owned reference metadata"
        if operation.get("async"):
            effect += " and retain the original task ID"
        rows.append(f"| `{action}` | `{operation['path']}` | {effect} |")
    table = "\n".join(rows)
    output_note = " GPT Image uses the URL response format." if spec.get("lookupModelPrefix") else ""
    usage = f"\n\n{spec['usage']}" if spec.get("usage") else ""
    return f'''# {name} for AnythingLLM

![{name} product icon]({spec['icon']})

Install this skill folder independently and open **Settings → Agent Skills**. Put an application key with {name} access into the password field. [Application keys]({TOKEN_URL})

| Operation | Endpoint | Behavior |
| --- | --- | --- |
{table}

For `lookup`, pass the original task ID and use `{{}}` for `request_json`. For the other operations, pass the documented JSON fields. A paid operation needs `confirm_paid: true` and approval in the live AnythingLLM session. The released v1.20.0 loader provides the interactive tool approval hook. On a submission, save the task ID and use it in later lookups. A lost or ambiguous response does not trigger a retry.

The skill accepts JSON requests. Paste public HTTPS media references where the product's JSON schema supports them. Local file multipart upload is outside this native entrypoint.{output_note} [Product API schema]({spec['guide']}){usage}

The source install folder uses `acedatacloud-{spec['id']}`. A Community Hub item gets its own ID from the publisher upload workflow. This source candidate has not been published in the Hub.
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify checked-in bundles without rewriting them")
    check = parser.parse_args().check
    handler = (ROOT / "media-handler.js").read_text()
    license_text = (ROOT / "skills" / "acedatacloud-suno" / "LICENSE.txt").read_text()
    for spec in json.loads((ROOT / "media-specs.json").read_text()):
        folder = ROOT / "skills" / ("acedatacloud-" + spec["id"])
        runtime = {name: spec[name] for name in ("name", "tasks", "operations")}
        for field in ("lookupModelPrefix", "resultContent"):
            if field in spec:
                runtime[field] = spec[field]
        files = {
            "plugin.json": json.dumps(manifest(spec), ensure_ascii=False, indent=2) + "\n",
            "handler.js": handler.replace("/*__PRODUCT__*/ {}", json.dumps(runtime, ensure_ascii=False, indent=2), 1),
            "README.md": readme(spec),
            "LICENSE.txt": license_text,
        }
        if not check:
            folder.mkdir(parents=True, exist_ok=True)
        for filename, text in files.items():
            path = folder / filename
            if check and (not path.is_file() or path.read_text() != text):
                raise SystemExit(f"Generated Skill bundle is stale: {path}")
            if not check:
                path.write_text(text)


if __name__ == "__main__":
    main()
