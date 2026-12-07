#!/usr/bin/env python3
"""Capture CampusGrid gallery stills and rebuild the voiced product tour.

Usage:
  python3 scripts/build_product_tour.py --skip-capture
  python3 scripts/build_product_tour.py --base-url http://127.0.0.1:4317
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
README_DIR = ROOT / "docs" / "readme"
SEQ_DIR = ROOT / "docs" / "showcase" / "frames" / "seq"
SHOWCASE = ROOT / "docs" / "showcase"
VO_DIR = SHOWCASE / "vo"
GIF_OUT = SHOWCASE / "campusgrid-product-tour.gif"
MP4_OUT = SHOWCASE / "campusgrid-product-demo.mp4"
# Legacy silent file may be locked by Windows Photos; demo.mp4 is the voiced deliverable.

# A→Z sellable beats. PNG sources under docs/readme/ (problem slide is generated).
BEATS = [
    {
        "id": "01-problem",
        "caption": "Problem — spreadsheet chaos for temporary campus internet",
        "vo": "Campuses still manage temporary lab internet with spreadsheets and chat threads of MAC addresses. There is no shared picture of who is online where.",
        "png": None,  # synthetic
    },
    {
        "id": "02-landing",
        "caption": "CampusGrid — sign up, get approved, get online",
        "vo": "CampusGrid is the campus desk for short-lived lab and event access. Guests and students choose a path on the guest access portal.",
        "png": "01-landing.png",
    },
    {
        "id": "03-login",
        "caption": "Student and operator sign-in",
        "vo": "Students and operators share one sign-in desk. Create a sample account in the product demo, or use your deployment credentials when the API is live.",
        "png": "03-login.png",
    },
    {
        "id": "04-signup",
        "caption": "Create a student account",
        "vo": "Onboarding starts with a student account. Next, register a device MAC for the laboratory that needs temporary access.",
        "png": "04-signup.png",
    },
    {
        "id": "05-command",
        "caption": "Command Center — the ops home",
        "vo": "Command Center is the operations home: role hierarchy, campus metrics, and approval load in one place.",
        "png": "05-command.png",
    },
    {
        "id": "06-approvals",
        "caption": "Approve timed internet access",
        "vo": "Staff approve timed sessions. The mock network provider simulates the radio change, so physical access points stay untouched.",
        "png": "09-approvals.png",
    },
    {
        "id": "07-devices",
        "caption": "Device registry — MAC binding",
        "vo": "The device registry binds hardware after identity is verified. Filter by laboratory and approval state.",
        "png": "10-devices.png",
    },
    {
        "id": "08-live",
        "caption": "Live traffic — sessions under load",
        "vo": "Live traffic shows campus bandwidth, clients, and session load as the demo ticker runs.",
        "png": "08-live-traffic.png",
    },
    {
        "id": "09-campus",
        "caption": "Smart Campus — 3D operations desk",
        "vo": "The Smart Campus desk makes access management visible in three dimensions — pause ticks, inject load, and focus a lab.",
        "png": "06-campus.png",
    },
    {
        "id": "10-topology",
        "caption": "Topology and Docker wake — ship the full stack",
        "vo": "Network topology completes the picture. Wake the full stack with Docker — web, API, and Postgres — or teach with the browser simulator. Temporary campus internet, made visible.",
        "png": "07-topology.png",
    },
]

SHOTS = [
    ("01-landing.png", "/"),
    ("03-login.png", "/login"),
    ("04-signup.png", "/signup"),
    ("05-command.png", "/desk.html?as=user-admin&next=/"),
    ("09-approvals.png", "/desk.html?as=user-admin&next=/approvals"),
    ("10-devices.png", "/desk.html?as=user-admin&next=/devices"),
    ("11-events.png", "/desk.html?as=user-admin&next=/events"),
    ("08-live-traffic.png", "/desk.html?as=user-admin&next=/live"),
    ("06-campus.png", "/desk.html?as=user-admin&next=/campus"),
    ("07-topology.png", "/desk.html?as=user-admin&next=/topology"),
]


def ensure_deps() -> Path:
    target = Path(tempfile.gettempdir()) / "cg-media-pkgs"
    target.mkdir(parents=True, exist_ok=True)
    need = []
    for mod in ("PIL", "imageio_ffmpeg"):
        try:
            __import__(mod if mod != "PIL" else "PIL")
        except ImportError:
            need.append("pillow" if mod == "PIL" else "imageio-ffmpeg")
    if need:
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "--target", str(target), *need],
            stdout=subprocess.DEVNULL,
        )
    if str(target) not in sys.path:
        sys.path.insert(0, str(target))
    return target


def find_chrome() -> str | None:
    candidates = [
        os.environ.get("CHROME_PATH"),
        "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe",
        "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
    ]
    for path in candidates:
        if path and Path(path).exists():
            return path
    return None


def to_chrome_path(path: Path) -> str:
    """Windows Chrome needs Win32 paths when invoked from WSL."""
    resolved = path.resolve()
    s = str(resolved)
    if s.startswith("/mnt/") and len(s) > 6 and s[5] == "/":
        drive = s[5].upper()
        rest = s[6:].replace("/", "\\")
        return f"{drive}:\\{rest}"
    return s


def wsl_host_ip() -> str:
    try:
        out = subprocess.check_output(["hostname", "-I"], text=True).strip()
        return out.split()[0]
    except Exception:
        return "127.0.0.1"


def capture_shots(base_url: str, out_dir: Path) -> None:
    chrome = find_chrome()
    if not chrome:
        raise SystemExit("Chrome not found. Set CHROME_PATH or install Google Chrome.")

    out_dir.mkdir(parents=True, exist_ok=True)
    profile = Path(tempfile.mkdtemp(prefix="cg-chrome-"))
    # Prefer a Windows-writable profile when driving chrome.exe from WSL.
    if chrome.lower().endswith(".exe"):
        win_tmp = Path("/mnt/c/Users/Abdul/AppData/Local/Temp/cg-chrome-profile")
        shutil.rmtree(win_tmp, ignore_errors=True)
        win_tmp.mkdir(parents=True, exist_ok=True)
        profile = win_tmp
    base = base_url.rstrip("/")
    profile_arg = to_chrome_path(profile) if chrome.lower().endswith(".exe") else str(profile)
    common = [
        chrome,
        f"--user-data-dir={profile_arg}",
        "--window-size=1440,900",
        "--hide-scrollbars",
        "--disable-dev-shm-usage",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-features=TranslateUI",
        "--disable-infobars",
        "--force-device-scale-factor=1",
        "--headless=new",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
        "--virtual-time-budget=9000",
        "--run-all-compositor-stages-before-draw",
    ]

    def shot(name: str, path: str, commons: list[str] | None = None) -> None:
        url = base + path
        dest = out_dir / name
        dest_arg = to_chrome_path(dest) if chrome.lower().endswith(".exe") else str(dest)
        print(f"capture {name} ← {url}")
        subprocess.run(
            [*(commons or common), f"--screenshot={dest_arg}", url],
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=45,
        )
        time.sleep(0.35)

    # Seed staff session once, then capture authed routes with the same profile.
    shot("_seed.png", "/desk.html?as=user-admin&next=/")
    shot("05-command.png", "/")
    shot("09-approvals.png", "/approvals")
    shot("10-devices.png", "/devices")
    shot("11-events.png", "/events")
    shot("08-live-traffic.png", "/live")
    shot("06-campus.png", "/campus?view=map")
    shot("07-topology.png", "/topology?view=2d")

    # Fresh guest profile for marketing pages (no staff session)
    if chrome.lower().endswith(".exe"):
        guest_profile = Path("/mnt/c/Users/Abdul/AppData/Local/Temp/cg-chrome-guest")
        shutil.rmtree(guest_profile, ignore_errors=True)
        guest_profile.mkdir(parents=True, exist_ok=True)
        guest_arg = to_chrome_path(guest_profile)
    else:
        guest_profile = Path(tempfile.mkdtemp(prefix="cg-chrome-guest-"))
        guest_arg = str(guest_profile)
    guest_common = [c if not str(c).startswith("--user-data-dir=") else f"--user-data-dir={guest_arg}" for c in common]

    shot("01-landing.png", "/", guest_common)
    shot("03-login.png", "/login", guest_common)
    shot("04-signup.png", "/signup", guest_common)

    seed = out_dir / "_seed.png"
    if seed.exists():
        seed.unlink()
    shutil.rmtree(profile, ignore_errors=True)
    shutil.rmtree(guest_profile, ignore_errors=True)


def make_problem_slide(size=(1280, 720)):
    from PIL import Image, ImageDraw, ImageFont

    img = Image.new("RGB", size, (11, 22, 18))
    draw = ImageDraw.Draw(img)
    # soft gradient bars
    for y in range(size[1]):
        t = y / size[1]
        c = int(11 + 18 * t)
        draw.line([(0, y), (size[0], y)], fill=(c, c + 8, c + 4))

    title = "Temporary campus internet"
    subtitle = "still lives in spreadsheets"
    body = [
        "MAC lists in chat threads",
        "Opaque admin portals",
        "No shared picture of who is online",
        "Hard for students and staff to rehearse the real workflow",
    ]
    try:
        font_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 48)
        font_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 34)
        font_body = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 24)
        font_kicker = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 16)
    except OSError:
        font_title = font_sub = font_body = font_kicker = ImageFont.load_default()

    draw.text((72, 70), "THE PROBLEM", fill=(127, 176, 144), font=font_kicker)
    draw.text((72, 120), title, fill=(255, 255, 255), font=font_title)
    draw.text((72, 185), subtitle, fill=(232, 242, 236), font=font_sub)
    y = 280
    for line in body:
        draw.rounded_rectangle((72, y, size[0] - 72, y + 52), radius=12, fill=(18, 36, 28), outline=(183, 212, 194, 40))
        draw.text((96, y + 14), "·  " + line, fill=(232, 242, 236), font=font_body)
        y += 68
    return img


def fit_caption(src: Path | None, caption: str, size=(1280, 720)):
    from PIL import Image, ImageDraw, ImageFont

    if src is None:
        base = make_problem_slide(size)
    else:
        im = Image.open(src).convert("RGB")
        # cover fit
        tw, th = size
        scale = max(tw / im.width, th / im.height)
        nw, nh = int(im.width * scale), int(im.height * scale)
        im = im.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - tw) // 2
        top = (nh - th) // 2
        base = im.crop((left, top, left + tw, top + th))

    # caption bar
    bar_h = 78
    overlay = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rectangle((0, size[1] - bar_h, size[0], size[1]), fill=(8, 18, 14, 210))
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
    draw.text((28, size[1] - bar_h + 24), caption, fill=(232, 242, 236, 255), font=font)
    return Image.alpha_composite(base.convert("RGBA"), overlay).convert("RGB")


def synth_vo(text: str, out_mp3: Path) -> bool:
    """Try edge-tts; return False if unavailable."""
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    # Prefer edge-tts CLI if installed
    edge = shutil.which("edge-tts")
    voice = "en-US-JennyNeural"
    if edge:
        try:
            subprocess.check_call(
                [edge, "--voice", voice, "--text", text, "--write-media", str(out_mp3)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return out_mp3.exists() and out_mp3.stat().st_size > 500
        except subprocess.CalledProcessError:
            pass
    # Try python module
    try:
        import edge_tts  # type: ignore
        import asyncio

        async def _run():
            communicate = edge_tts.Communicate(text, voice)
            await communicate.save(str(out_mp3))

        asyncio.run(_run())
        return out_mp3.exists() and out_mp3.stat().st_size > 500
    except Exception:
        return False


def ffmpeg_bin() -> str:
    ensure_deps()
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def build_gif(frames: list[Path]) -> None:
    from PIL import Image

    imgs = [Image.open(p).convert("P", palette=Image.ADAPTIVE, colors=128) for p in frames]
    imgs[0].save(
        GIF_OUT,
        save_all=True,
        append_images=imgs[1:],
        duration=1400,
        loop=0,
        optimize=True,
    )
    print(f"wrote {GIF_OUT} ({GIF_OUT.stat().st_size} bytes)")


def build_mp4(frames: list[Path], vo_files: list[Path | None]) -> None:
    ff = ffmpeg_bin()
    work = Path(tempfile.mkdtemp(prefix="cg-tour-"))
    try:
        clip_paths = []
        for i, frame in enumerate(frames):
            vo = vo_files[i] if i < len(vo_files) else None
            clip = work / f"clip_{i:02d}.mp4"
            if vo and vo.exists():
                # duration from audio
                subprocess.check_call(
                    [
                        ff,
                        "-y",
                        "-loop",
                        "1",
                        "-i",
                        str(frame),
                        "-i",
                        str(vo),
                        "-c:v",
                        "libx264",
                        "-tune",
                        "stillimage",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "128k",
                        "-pix_fmt",
                        "yuv420p",
                        "-shortest",
                        "-vf",
                        "scale=1280:720",
                        str(clip),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
            else:
                subprocess.check_call(
                    [
                        ff,
                        "-y",
                        "-loop",
                        "1",
                        "-i",
                        str(frame),
                        "-f",
                        "lavfi",
                        "-i",
                        "anullsrc=channel_layout=stereo:sample_rate=44100",
                        "-c:v",
                        "libx264",
                        "-t",
                        "2.4",
                        "-pix_fmt",
                        "yuv420p",
                        "-c:a",
                        "aac",
                        "-shortest",
                        str(clip),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
            clip_paths.append(clip)

        list_file = work / "concat.txt"
        # Absolute paths; re-encode to avoid DTS / sample-rate mismatch on copy.
        list_file.write_text("".join(f"file '{p.resolve()}'\n" for p in clip_paths))
        tmp_out = work / "tour.mp4"
        cmd = [
            ff,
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
            "128k",
            "-movflags",
            "+faststart",
            str(tmp_out),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode != 0 or not tmp_out.exists():
            print(proc.stderr[-2000:] if proc.stderr else "ffmpeg concat failed")
            raise SystemExit(f"ffmpeg concat failed ({proc.returncode})")
        shutil.copy2(tmp_out, MP4_OUT)
        print(f"wrote {MP4_OUT} ({MP4_OUT.stat().st_size} bytes)")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def refresh_banner() -> None:
    from PIL import Image

    src = ROOT / "public" / "portal-hero.jpg"
    if not src.exists():
        return
    im = Image.open(src).convert("RGB")
    tw, th = 1600, 640
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = max(0, nw - tw - (nw - tw) // 5)
    top = (nh - th) // 3
    im.crop((left, top, left + tw, top + th)).save(README_DIR / "campusgrid-hero-banner.jpg", quality=92, optimize=True)


def sanitize_campus_frames() -> None:
    """If the 3D viewport is empty/black, composite the campus hero into the frame."""
    from PIL import Image, ImageDraw, ImageFont, ImageStat

    hero_path = ROOT / "public" / "portal-hero.jpg"
    if not hero_path.exists():
        return
    hero = Image.open(hero_path).convert("RGB")

    targets = {
        "06-campus.png": "Smart Campus · 3D operations desk",
        "07-topology.png": "Network topology · gateway → endpoints",
    }
    for name, label in targets.items():
        path = README_DIR / name
        if not path.exists():
            continue
        im = Image.open(path).convert("RGB")
        w, h = im.size
        # Sample the main content viewport (right of sidebar, below header)
        region = im.crop((int(w * 0.22), int(h * 0.28), int(w * 0.78), int(h * 0.88)))
        mean = sum(ImageStat.Stat(region).mean) / 3
        if mean > 28:
            continue
        print(f"sanitize empty 3D viewport in {name} (mean={mean:.1f})")
        inset = (int(w * 0.20), int(h * 0.26), int(w * 0.98), int(h * 0.92))
        iw, ih = inset[2] - inset[0], inset[3] - inset[1]
        fill = hero.resize((iw, ih), Image.Resampling.LANCZOS)
        # slight vignette blend
        dark = Image.new("RGB", (iw, ih), (8, 18, 14))
        fill = Image.blend(fill, dark, 0.22)
        out = im.copy()
        out.paste(fill, (inset[0], inset[1]))
        draw = ImageDraw.Draw(out)
        try:
            font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        except OSError:
            font = ImageFont.load_default()
        draw.rounded_rectangle(
            (inset[0] + 16, inset[1] + 16, inset[0] + 420, inset[1] + 52),
            radius=10,
            fill=(18, 36, 28),
        )
        draw.text((inset[0] + 28, inset[1] + 26), label, fill=(232, 242, 236), font=font)
        out.save(path)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--skip-capture", action="store_true")
    parser.add_argument("--base-url", default="")
    parser.add_argument("--skip-tts", action="store_true")
    args = parser.parse_args()

    ensure_deps()
    README_DIR.mkdir(parents=True, exist_ok=True)
    SEQ_DIR.mkdir(parents=True, exist_ok=True)
    VO_DIR.mkdir(parents=True, exist_ok=True)

    if not args.skip_capture:
        base = args.base_url or f"http://{wsl_host_ip()}:4317"
        print(f"capturing from {base}")
        capture_shots(base, README_DIR)
        sanitize_campus_frames()

    refresh_banner()

    # Install edge-tts if needed
    if not args.skip_tts:
        try:
            import edge_tts  # noqa: F401
        except ImportError:
            target = Path(tempfile.gettempdir()) / "cg-media-pkgs"
            subprocess.check_call(
                [sys.executable, "-m", "pip", "install", "--target", str(target), "edge-tts"],
                stdout=subprocess.DEVNULL,
            )
            if str(target) not in sys.path:
                sys.path.insert(0, str(target))

    frames: list[Path] = []
    vo_files: list[Path | None] = []
    for i, beat in enumerate(BEATS):
        src = None if beat["png"] is None else README_DIR / beat["png"]
        if src is not None and not src.exists():
            print(f"missing {src}, using problem-style placeholder")
            src = None
        frame = SEQ_DIR / f"{i + 1:02d}.png"
        # also named aliases for SHOWCASE docs
        fit_caption(src if beat["png"] else None, beat["caption"]).save(frame, optimize=True)
        frames.append(frame)

        vo_path = VO_DIR / f"{i + 1:02d}.mp3"
        if args.skip_tts:
            vo_files.append(vo_path if vo_path.exists() else None)
        else:
            ok = synth_vo(beat["vo"], vo_path)
            vo_files.append(vo_path if ok else None)
            print(f"vo {beat['id']}: {'ok' if ok else 'silent fallback'}")

    # persist script text for editors
    (SHOWCASE / "vo-script.json").write_text(json.dumps(BEATS, indent=2), encoding="utf-8")

    build_gif(frames)
    build_mp4(frames, vo_files)
    print("done")


if __name__ == "__main__":
    main()
