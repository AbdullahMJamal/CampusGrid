#!/usr/bin/env python3
"""Beat-aligned CampusGrid demo: each spoken line matches the screen shown.

Rebuild:
  PYTHONPATH=/tmp/cg-media-pkgs python3 scripts/buildathon_video.py
"""

from __future__ import annotations

import asyncio
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "showcase"
README = ROOT / "docs" / "readme"
SEQ = OUT / "frames" / "seq"
AUDIO = OUT / "audio"
BEATS_FULL = OUT / "script_beats.json"
BEATS_ELEV = OUT / "script_elevator_beats.json"
W, H = 1920, 1080
BRAND = "0B1612"
VOICE = "en-US-AndrewNeural"


def ensure_deps() -> None:
    target = Path(tempfile.gettempdir()) / "cg-media-pkgs"
    target.mkdir(parents=True, exist_ok=True)
    need = []
    for mod, pkg in (("PIL", "pillow"), ("imageio_ffmpeg", "imageio-ffmpeg"), ("edge_tts", "edge-tts")):
        try:
            __import__(mod if mod != "PIL" else "PIL")
        except ImportError:
            need.append(pkg)
    if need:
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "--target", str(target), *need],
            stdout=subprocess.DEVNULL,
        )
    if str(target) not in sys.path:
        sys.path.insert(0, str(target))


def ffmpeg() -> str:
    ensure_deps()
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def duration(path: Path) -> float:
    r = subprocess.run([ffmpeg(), "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)", r.stderr)
    if not m:
        raise RuntimeError(f"no duration for {path}\n{r.stderr[-400:]}")
    h, mi, s = m.groups()
    return int(h) * 3600 + int(mi) * 60 + float(s)


def load_beats(path: Path) -> list[dict]:
    return json.loads(path.read_text(encoding="utf-8"))


def scale_frame(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            ffmpeg(),
            "-y",
            "-i",
            str(src),
            "-vf",
            f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},format=yuv420p",
            str(dst),
        ],
        check=True,
        capture_output=True,
    )


async def synth_beat(text: str, out_mp3: Path, voice: str = VOICE) -> None:
    import edge_tts

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    if out_mp3.exists() and out_mp3.stat().st_size > 800:
        return
    last_err: Exception | None = None
    for attempt in range(6):
        try:
            await edge_tts.Communicate(text.strip(), voice).save(str(out_mp3))
            if out_mp3.exists() and out_mp3.stat().st_size > 800:
                return
        except Exception as exc:  # noqa: BLE001 — retry transient edge-tts drops
            last_err = exc
            await asyncio.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"TTS failed for {out_mp3.name}: {last_err}")


def make_clip(frame: Path, audio: Path, out: Path, pad: float = 0.35) -> float:
    """Still + VO; returns clip duration seconds.

    Normalize every beat to 1280x720 / 30fps / 44.1k stereo so concat never
    truncates the last spoken line.
    """
    aud = duration(audio)
    hold = aud + pad
    subprocess.run(
        [
            ffmpeg(),
            "-y",
            "-loop",
            "1",
            "-i",
            str(frame),
            "-i",
            str(audio),
            "-vf",
            f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p",
            "-c:v",
            "libx264",
            "-tune",
            "stillimage",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-af",
            f"aresample=44100,apad=whole_dur={hold:.3f}",
            "-t",
            f"{hold:.3f}",
            "-movflags",
            "+faststart",
            str(out),
        ],
        check=True,
        capture_output=True,
    )
    return duration(out)


def concat_clips(clips: list[Path], out: Path, title: str) -> None:
    work = AUDIO / f"_concat_{out.stem}"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    # re-encode concat for clean A/V
    list_file = work / "list.txt"
    list_file.write_text("".join(f"file '{c.resolve().as_posix()}'\n" for c in clips), encoding="utf-8")
    tmp = work / "joined.mp4"
    subprocess.run(
        [
            ffmpeg(),
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(list_file),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            "-metadata",
            f"title={title}",
            "-metadata",
            "artist=CampusGrid",
            str(tmp),
        ],
        check=True,
        capture_output=True,
    )
    # Soft fades, but keep the final spoken line fully audible (fade only tail pad).
    dur = duration(tmp)
    fade_out_start = max(0.1, dur - 0.35)
    subprocess.run(
        [
            ffmpeg(),
            "-y",
            "-i",
            str(tmp),
            "-af",
            f"afade=t=in:st=0:d=0.2,afade=t=out:st={fade_out_start:.2f}:d=0.3",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            str(out),
        ],
        check=True,
        capture_output=True,
    )


def write_ass(path: Path, title: str, captions: list[tuple[float, float, str]]) -> None:
    def ts(sec: float) -> str:
        h = int(sec // 3600)
        m = int((sec % 3600) // 60)
        s = sec % 60
        return f"{h}:{m:02d}:{s:05.2f}"

    lines = [
        "[Script Info]",
        f"Title: {title}",
        "ScriptType: v4.00+",
        "WrapStyle: 0",
        "ScaledBorderAndShadow: yes",
        "PlayResX: 1920",
        "PlayResY: 1080",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        "Style: Default,DejaVu Sans,28,&H00F2F8F4,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0.4,0,1,0,0,2,64,64,34,1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    for start, end, text in captions:
        safe = text.replace("\n", "\\N")
        lines.append(f"Dialogue: 0,{ts(start)},{ts(end)},Default,,0,0,0,,{safe}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def burn_captions(video: Path, ass: Path) -> None:
    tmp = video.with_name(video.stem + "-captioned.mp4")
    ass_esc = str(ass.resolve()).replace("\\", "/").replace(":", "\\:")
    vf = f"drawbox=x=0:y=ih-100:w=iw:h=100:color=0x{BRAND}:t=fill,ass={ass_esc}"
    r = subprocess.run(
        [
            ffmpeg(),
            "-y",
            "-i",
            str(video),
            "-vf",
            vf,
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            str(tmp),
        ],
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-800:])
    tmp.replace(video)
    print(f"Burned voice captions → {video.name}")


def build_gif(frames: list[Path], out: Path, hold_ms: int = 1100) -> None:
    from PIL import Image

    imgs = [
        Image.open(p).convert("RGB").resize((960, 540), Image.Resampling.LANCZOS).convert("P", palette=Image.ADAPTIVE, colors=128)
        for p in frames
    ]
    imgs[0].save(out, save_all=True, append_images=imgs[1:], duration=hold_ms, loop=0, optimize=True)
    print(f"Wrote {out.name} ({out.stat().st_size} bytes)")


async def build_program(beats: list[dict], out_mp4: Path, ass_path: Path, title: str, vo_out: Path) -> list[Path]:
    """TTS each beat, clip each screen to that VO, concat. Returns seq frame paths."""
    work = AUDIO / f"_beats_{out_mp4.stem}"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    SEQ.mkdir(parents=True, exist_ok=True)

    # Use real product captures only — no aerial composites over campus/topology.
    clips: list[Path] = []
    frames: list[Path] = []
    captions: list[tuple[float, float, str]] = []
    t = 0.0
    vo_parts: list[Path] = []

    for i, beat in enumerate(beats, 1):
        src = README / beat["png"]
        if not src.exists():
            raise SystemExit(f"missing still {src}")
        frame = SEQ / f"{i:02d}-{beat['id']}.png"
        scale_frame(src, frame)
        frames.append(frame)

        mp3 = work / f"{i:02d}.mp3"
        print(f"VO {beat['id']}: {beat['vo'][:70]}…")
        await synth_beat(beat["vo"], mp3)
        vo_parts.append(mp3)

        clip = work / f"{i:02d}.mp4"
        # Extra tail on the closing beat so the last sentence never feels cut off.
        pad = 1.15 if i == len(beats) else 0.35
        clip_dur = make_clip(frame, mp3, clip, pad=pad)
        clips.append(clip)

        # Caption = what the voice is saying on this screen (soft-wrapped)
        spoken = " ".join(beat["vo"].split())
        if len(spoken) > 86:
            words = spoken.split()
            line1, line2, n = [], [], 0
            for w in words:
                if n + len(w) + 1 <= 86 and not line2:
                    line1.append(w)
                    n += len(w) + 1
                else:
                    line2.append(w)
            cap = " ".join(line1) if not line2 else "\\N".join([" ".join(line1), " ".join(line2)])
        else:
            cap = spoken
        captions.append((t + 0.12, t + max(0.8, clip_dur - 0.15), cap))
        print(f"  screen {beat['png']}  {clip_dur:.1f}s")
        t += clip_dur

    # stitch continuous VO file for docs
    vo_list = work / "vo_list.txt"
    vo_list.write_text("".join(f"file '{p.resolve().as_posix()}'\n" for p in vo_parts), encoding="utf-8")
    subprocess.run(
        [ffmpeg(), "-y", "-f", "concat", "-safe", "0", "-i", str(vo_list), "-c", "copy", str(vo_out)],
        check=True,
        capture_output=True,
    )

    write_ass(ass_path, title, captions)
    concat_clips(clips, out_mp4, title)
    burn_captions(out_mp4, ass_path)
    print(f"Wrote {out_mp4.name} ({duration(out_mp4):.1f}s) — {len(beats)} aligned beats")
    return frames


def sync_script_txt() -> None:
    """Keep script_full.txt / elevator txt as readable joins of beat VO."""
    full = load_beats(BEATS_FULL)
    elev = load_beats(BEATS_ELEV)
    (OUT / "script_full.txt").write_text("\n\n".join(b["vo"] for b in full) + "\n", encoding="utf-8")
    (OUT / "script_elevator.txt").write_text(" ".join(b["vo"] for b in elev) + "\n", encoding="utf-8")


def main() -> None:
    ensure_deps()
    AUDIO.mkdir(parents=True, exist_ok=True)
    sync_script_txt()

    full_frames = asyncio.run(
        build_program(
            load_beats(BEATS_FULL),
            OUT / "campusgrid-product-demo.mp4",
            AUDIO / "full.ass",
            "CampusGrid Product Walkthrough",
            OUT / "campusgrid-walkthrough-vo.mp3",
        )
    )
    elev_frames = asyncio.run(
        build_program(
            load_beats(BEATS_ELEV),
            OUT / "campusgrid-elevator.mp4",
            AUDIO / "elevator.ass",
            "CampusGrid Elevator Pitch",
            OUT / "campusgrid-elevator-vo.mp3",
        )
    )

    # GIF uses unique screens from full story (dedupe consecutive same png by frame path order)
    gif_frames = []
    seen = set()
    for beat, frame in zip(load_beats(BEATS_FULL), full_frames):
        if beat["png"] in seen and beat["id"] != "portal":
            continue
        # include portal even if same png as problem — skip duplicate file reuse for gif
        if beat["png"] in seen:
            continue
        seen.add(beat["png"])
        gif_frames.append(frame)
    if not gif_frames:
        gif_frames = full_frames
    build_gif(gif_frames, OUT / "campusgrid-product-tour.gif")
    build_gif(elev_frames, OUT / "campusgrid-elevator.gif", hold_ms=900)

    # Prepend 1.0s hero bumper onto the main walkthrough
    prepend_hero_bumper(OUT / "campusgrid-product-demo.mp4")
    print("done")


def prepend_hero_bumper(demo: Path) -> None:
    """Put the 1.0s hero thumb at the start of the full walkthrough."""
    hero = OUT / "campusgrid-hero-thumb.mp4"
    if not hero.exists() or not demo.exists():
        print("skip hero prepend (missing bumper or demo)")
        return
    work = Path(tempfile.mkdtemp(prefix="cg-herojoin-"))
    h = work / "h.mp4"
    d = work / "d.mp4"
    out = work / "full.mp4"
    ff = ffmpeg()
    for src, dst, extra in (
        (hero, h, ["-t", "1.0"]),
        (demo, d, []),
    ):
        subprocess.run(
            [
                ff,
                "-y",
                "-i",
                str(src),
                "-vf",
                "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p",
                *extra,
                "-c:v",
                "libx264",
                "-c:a",
                "aac",
                "-ar",
                "44100",
                "-ac",
                "2",
                "-b:a",
                "192k",
                str(dst),
            ],
            check=True,
            capture_output=True,
        )
    subprocess.run(
        [
            ff,
            "-y",
            "-i",
            str(h),
            "-i",
            str(d),
            "-filter_complex",
            "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]",
            "-map",
            "[v]",
            "-map",
            "[a]",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            str(out),
        ],
        check=True,
        capture_output=True,
    )
    shutil.copy2(out, demo)
    print(f"Prepended 1.0s hero bumper → {demo.name} ({duration(demo):.1f}s)")


if __name__ == "__main__":
    main()
