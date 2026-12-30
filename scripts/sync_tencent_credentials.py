"""Bundle the shared loader for users installing one Tencent Cloud skill."""
from pathlib import Path

skills = Path(__file__).resolve().parents[1] / "skills"
source = skills / "_shared/tencent_credentials.py"
for name in ("cls", "cls-alarm", "cos", "dns", "edgeone", "tke"):
    (skills / f"tencentcloud-{name}/scripts" / source.name).write_bytes(source.read_bytes())
