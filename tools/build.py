#!/usr/bin/env python3
"""Assemble the deployable single-file Altium JScript and copy its DFM.

Run tools/build_language.py first if BoardEdgeLanguage.js changed.
Usage:  python tools/build.py
"""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
DIST = ROOT / "dist"


def main():
    DIST.mkdir(exist_ok=True)
    parts = []
    for name in ("BoardEdgeCore.js", "BoardEdgeLanguage.js", "BoardEdgeGenerator.js"):
        text = (SRC / name).read_text(encoding="ascii")
        parts.append(text.replace("\r\n", "\n").replace("\r", "\n").rstrip() + "\n")
    header = (
        "/*\n"
        " * AD Board Edge Generator -- GENERATED DEPLOYMENT FILE.\n"
        " * Assembled from src/BoardEdgeCore.js + src/BoardEdgeLanguage.js +\n"
        " * src/BoardEdgeGenerator.js by tools/build.py. Edit the sources, not this file.\n"
        " * Altium Designer 16+ scripting plug-in (JScript, ASCII source).\n"
        " */\n\n"
    )
    combined = header + "\n\n".join(parts)
    # Bytes: ASCII only, LF newlines, no BOM.
    (DIST / "BoardEdgeGenerator.js").write_bytes(combined.encode("ascii"))
    shutil.copyfile(SRC / "BoardEdgeGenerator.dfm", DIST / "BoardEdgeGenerator.dfm")
    js_size = (DIST / "BoardEdgeGenerator.js").stat().st_size
    print("Built dist/BoardEdgeGenerator.js (%d bytes) and dist/BoardEdgeGenerator.dfm" % js_size)


if __name__ == "__main__":
    main()
