"""Product credentials for standalone CLIs. Edit skills/_shared and run
python3 scripts/sync_tencent_credentials.py to refresh the bundled copies.
"""
import os
from pathlib import Path


def credentials(product: str) -> tuple[str, str]:
    """Select one complete pair without exporting secrets to subprocesses."""
    names = tuple(f"TENCENT_CLOUD_{product}_SECRET_{field}" for field in ("ID", "KEY"))
    if any(name in os.environ for name in names):
        values = os.environ
    else:
        override = os.environ.get("TENCENT_CLOUD_ENV_FILE")
        folder = Path.home() / ".config" / "acedatacloud" / "tencent-cloud"
        if override or folder.exists():
            path = Path(override).expanduser() if override else folder / f"{product.lower()}.env"
            values = {}
            try:
                lines = path.read_text(encoding="utf-8").splitlines()
            except (OSError, UnicodeError):
                raise SystemExit(f"Cannot read the {product} credential file: {path}") from None
            for line in lines:
                key, sep, value = line.strip().removeprefix("export ").lstrip().partition("=")
                if sep and key.strip() in names:
                    values.setdefault(key.strip(), value.strip().strip("\"'"))
        else:
            # Standalone agents can receive this pair from the Tencent Cloud connector.
            names = ("TENCENTCLOUD_SECRET_ID", "TENCENTCLOUD_SECRET_KEY")
            values = os.environ
    secret_id, secret_key = (values.get(name) for name in names)
    if not secret_id or not secret_key:
        raise SystemExit(f"Missing {product} credentials. Set both {names[0]} and {names[1]}.")
    return secret_id, secret_key
