#!/usr/bin/env bash
# Generate CampusGrid showcase voiceovers (Vizent-style continuous VO).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${ROOT}/docs/showcase"
VOICE="${VOICE:-en-US-AndrewNeural}"
PY="${PYTHON:-python3}"
PKG="${TMPDIR:-/tmp}/cg-media-pkgs"

mkdir -p "${OUT}/audio" "${PKG}"
"$PY" -m pip install --target "${PKG}" -q edge-tts >/dev/null
export PYTHONPATH="${PKG}${PYTHONPATH:+:$PYTHONPATH}"
EDGE="$PY -m edge_tts"

$EDGE --voice "$VOICE" --file "${OUT}/script_full.txt" \
  --write-media "${OUT}/campusgrid-walkthrough-vo.mp3" \
  --write-subtitles "${OUT}/audio/full.vtt"

$EDGE --voice "$VOICE" --file "${OUT}/script_elevator.txt" \
  --write-media "${OUT}/campusgrid-elevator-vo.mp3" \
  --write-subtitles "${OUT}/audio/elevator.vtt"

"$PY" - <<PY
from pathlib import Path
out = Path("${OUT}")
for p in ["campusgrid-walkthrough-vo.mp3", "campusgrid-elevator-vo.mp3"]:
    f = out / p
    print(f"{p}: {f.stat().st_size} bytes")
PY
