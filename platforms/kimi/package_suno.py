"""Compatibility CLI for building an individual Suno release."""

import argparse
from pathlib import Path

if __package__:
    from . import packages
else:
    import packages

CATALOG = packages.CATALOG
SHARED = packages.ROOT / "skills/suno-music"
dump = packages.dump
update_catalog = packages.update_catalog


def build(archive, version=None):
    packages.build("suno", archive, version)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    pack = commands.add_parser("build")
    pack.add_argument("archive", type=Path)
    pack.add_argument("--version")
    catalog = commands.add_parser("catalog")
    catalog.add_argument("archive", type=Path)
    catalog.add_argument("source")
    args = parser.parse_args()
    if args.action == "build":
        build(args.archive, args.version)
    else:
        update_catalog(args.archive, args.source)
