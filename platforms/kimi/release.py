"""Publish tested archives first, then prepare one verified publisher-catalog update."""

import argparse
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from packages import plan, update_catalog


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True).strip()


def publish(directory, candidate):
    service, tag = candidate["service"], candidate["tag"]
    archive = directory / f"{service}.zip"
    existing = subprocess.run(["gh", "release", "view", tag], capture_output=True)
    if existing.returncode:
        gh("release", "create", tag, "--target", candidate["revision"], "--draft", "--latest=false",
           "--title", f"{service} for Kimi Code {candidate['version']}",
           "--notes", f"Native {service} plugin tested with Kimi Code CLI 2.9.0.")
    release = json.loads(gh("release", "view", tag, "--json", "assets,isDraft"))
    if archive.name not in {a["name"] for a in release["assets"]}:
        gh("release", "upload", tag, str(archive))
    with TemporaryDirectory() as tmp:
        downloaded = Path(tmp) / archive.name
        gh("release", "download", tag, "--pattern", archive.name, "--output", str(downloaded))
        if downloaded.read_bytes() != archive.read_bytes():
            raise ValueError(f"Existing release differs from the verified archive: {tag}")
        if release["isDraft"]:
            gh("release", "edit", tag, "--draft=false", "--latest=false")
        subprocess.run(["curl", "-fsSL", "--retry", "3", "--retry-all-errors",
                        candidate["url"], "-o", str(downloaded)], check=True)
        if downloaded.read_bytes() != archive.read_bytes():
            raise ValueError(f"The public ZIP does not match: {tag}")
    update_catalog(archive, candidate["url"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    verified = json.loads((args.directory / "plan.json").read_bytes())
    current = plan()
    # Every outstanding main revision must have passed this run's host checks.
    # A newer main run will reconcile the full set if this snapshot is stale.
    ready = bool(current) and all(candidate in verified for candidate in current)
    if ready:
        for candidate in current:
            publish(args.directory, candidate)
    print("ready=" + str(ready).lower())
