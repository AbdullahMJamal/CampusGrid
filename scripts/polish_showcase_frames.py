#!/usr/bin/env python3
"""Polish campus/topology stills + build a 2s hero bumper for posting."""

from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
README = ROOT / "docs" / "readme"
SHOW = ROOT / "docs" / "showcase"
PUBLIC = ROOT / "public"


def ensure_deps() -> None:
    target = Path(tempfile.gettempdir()) / "cg-media-pkgs"
    target.mkdir(parents=True, exist_ok=True)
    try:
        from PIL import Image  # noqa: F401
        import imageio_ffmpeg  # noqa: F401
    except ImportError:
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "--target", str(target), "pillow", "imageio-ffmpeg"],
            stdout=subprocess.DEVNULL,
        )
    if str(target) not in sys.path:
        sys.path.insert(0, str(target))


def polish_campus() -> None:
    from PIL import Image, ImageDraw, ImageFont, ImageEnhance

    path = README / "06-campus.png"
    hero = PUBLIC / "portal-hero.jpg"
    if not path.exists() or not hero.exists():
        return
    base = Image.open(path).convert("RGB")
    w, h = base.size
    # Main viewport under simulator cards (approx)
    inset = (int(w * 0.205), int(h * 0.455), int(w * 0.72), int(h * 0.93))
    iw, ih = inset[2] - inset[0], inset[3] - inset[1]
    fill = Image.open(hero).convert("RGB")
    fill = ImageEnhance.Contrast(fill).enhance(1.06)
    fill = fill.resize((iw, ih), Image.Resampling.LANCZOS)
    # darken edges slightly
    dark = Image.new("RGB", (iw, ih), (6, 14, 10))
    fill = Image.blend(fill, dark, 0.12)
    out = base.copy()
    out.paste(fill, (inset[0], inset[1]))
    draw = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
    except OSError:
        font = small = ImageFont.load_default()
    # live pills
    pills = [
        (inset[0] + 14, inset[1] + 14, "3D CAMPUS · LIVE", (45, 106, 79)),
        (inset[0] + 160, inset[1] + 14, "2 SESSIONS", (18, 36, 28)),
        (inset[0] + 270, inset[1] + 14, "INN-01 ONLINE", (18, 36, 28)),
    ]
    for x, y, label, fill_c in pills:
        tw = draw.textlength(label, font=small) if hasattr(draw, "textlength") else len(label) * 7
        draw.rounded_rectangle((x, y, x + tw + 18, y + 26), radius=13, fill=fill_c, outline=(183, 212, 194))
        draw.text((x + 9, y + 6), label, fill=(242, 248, 244), font=small)
    draw.rounded_rectangle(
        (inset[0] + 14, inset[3] - 42, inset[0] + 360, inset[3] - 14),
        radius=10,
        fill=(10, 22, 16),
    )
    draw.text((inset[0] + 24, inset[3] - 36), "Temporary access visible on the campus desk", fill=(232, 242, 236), font=font)
    out.save(path, optimize=True)
    print(f"polished {path.name}")


def polish_topology() -> None:
    """If 2D capture isn't ready, draw a crisp network path into the viewport."""
    from PIL import Image, ImageDraw, ImageFont

    path = README / "07-topology.png"
    if not path.exists():
        return
    base = Image.open(path).convert("RGB")
    w, h = base.size
    # Viewport roughly left of node detail panel
    inset = (int(w * 0.205), int(h * 0.22), int(w * 0.74), int(h * 0.93))
    iw, ih = inset[2] - inset[0], inset[3] - inset[1]
    canvas = Image.new("RGB", (iw, ih), (5, 12, 10))
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
        mono = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 11)
    except OSError:
        font = small = mono = ImageFont.load_default()

    # subtle grid
    for x in range(0, iw, 36):
        draw.line([(x, 0), (x, ih)], fill=(18, 36, 28))
    for y in range(0, ih, 36):
        draw.line([(0, y), (iw, y)], fill=(18, 36, 28))

    layers = [
        ("GATEWAY", [(0.5, 0.12)]),
        ("FIREWALL", [(0.5, 0.26)]),
        ("CORE", [(0.5, 0.40)]),
        ("SWITCHES", [(0.28, 0.56), (0.50, 0.56), (0.72, 0.56)]),
        ("ACCESS POINTS", [(0.18, 0.72), (0.38, 0.72), (0.62, 0.72), (0.82, 0.72)]),
        ("ENDPOINTS", [(0.12, 0.88), (0.28, 0.88), (0.44, 0.88), (0.60, 0.88), (0.76, 0.88), (0.90, 0.88)]),
    ]
    coords = []
    for li, (label, pts) in enumerate(layers):
        layer_pts = []
        for px, py in pts:
            x, y = int(px * iw), int(py * ih)
            layer_pts.append((x, y))
            r = 16 if li < 3 else 12 if li < 5 else 9
            color = (45, 106, 79) if li < 5 else (127, 176, 144)
            draw.ellipse((x - r, y - r, x + r, y + r), fill=color, outline=(183, 212, 194))
            if li < 3:
                draw.text((x + r + 8, y - 8), label.title(), fill=(232, 242, 236), font=font)
        coords.append(layer_pts)
        if li >= 3:
            draw.text((16, int(pts[0][1] * ih) - 28), label, fill=(127, 176, 144), font=mono)

    # links between layers
    for a, b in zip(coords, coords[1:]):
        for x1, y1 in a:
            for x2, y2 in b:
                draw.line([(x1, y1), (x2, y2)], fill=(45, 90, 67), width=2)

    draw.rounded_rectangle((14, 14, 340, 44), radius=12, fill=(18, 36, 28), outline=(183, 212, 194))
    draw.text((24, 22), "Gateway → firewall → core → AP → endpoint", fill=(232, 242, 236), font=small)
    draw.rounded_rectangle((iw - 150, 14, iw - 14, 44), radius=12, fill=(45, 106, 79))
    draw.text((iw - 138, 22), "LIVE PATH", fill=(255, 255, 255), font=font)

    out = base.copy()
    out.paste(canvas, (inset[0], inset[1]))
    # Fill node detail panel with sample content if empty-looking
    panel = (int(w * 0.76), int(h * 0.22), int(w * 0.985), int(h * 0.93))
    pd = ImageDraw.Draw(out)
    pd.rectangle(panel, fill=(255, 255, 255))
    try:
        title_f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
        body_f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
    except OSError:
        title_f = body_f = ImageFont.load_default()
    px, py = panel[0] + 18, panel[1] + 18
    pd.text((px, py), "Node detail", fill=(20, 36, 28), font=title_f)
    rows = [
        ("Core router", "ONLINE"),
        ("Role", "campus backbone"),
        ("Live sessions", "2"),
        ("Temp guests", "1 approved"),
        ("Path", "GW → FW → Core"),
    ]
    y = py + 40
    for k, v in rows:
        pd.text((px, y), k, fill=(92, 114, 102), font=body_f)
        pd.text((px, y + 18), v, fill=(20, 36, 28), font=title_f)
        y += 52
    out.save(path, optimize=True)
    print(f"polished {path.name}")


def hero_bumper() -> None:
    """2-second hero thumbnail/bumper for posting anywhere."""
    from PIL import Image, ImageDraw, ImageFont, ImageEnhance
    import imageio_ffmpeg

    hero = PUBLIC / "portal-hero.jpg"
    if not hero.exists():
        return
    # Poster still
    im = Image.open(hero).convert("RGB")
    tw, th = 1600, 900
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 5
    frame = im.crop((left, top, left + tw, top + th))
    frame = ImageEnhance.Contrast(frame).enhance(1.05)
    # left gradient for type
    overlay = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for x in range(0, int(tw * 0.55)):
        a = int(170 * (1 - x / (tw * 0.55)))
        od.line([(x, 0), (x, th)], fill=(8, 18, 14, a))
    od.rectangle((0, th - 90, tw, th), fill=(8, 18, 14, 210))
    try:
        display = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 64)
        mono = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 18)
        body = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
    except OSError:
        display = mono = body = ImageFont.load_default()
    composed = Image.alpha_composite(frame.convert("RGBA"), overlay)
    d = ImageDraw.Draw(composed)
    d.text((56, 70), "CAMPUSGRID", fill=(127, 176, 144, 255), font=mono)
    d.text((56, 120), "Temporary campus", fill=(255, 255, 255, 255), font=display)
    d.text((56, 195), "internet, made visible.", fill=(255, 255, 255, 255), font=display)
    d.text((56, 290), "Guests & students request access. Staff approve a timed session.", fill=(232, 242, 236, 230), font=body)
    d.text((56, th - 58), "Sign up · Get approved · Get online", fill=(232, 242, 236, 255), font=body)

    poster = SHOW / "campusgrid-hero-thumb.jpg"
    banner = README / "campusgrid-hero-banner.jpg"
    composed.convert("RGB").save(poster, quality=92, optimize=True)
    # wide banner 16:5
    bw, bh = 1600, 500
    ban = composed.convert("RGB").resize((bw, int(composed.height * bw / composed.width)), Image.Resampling.LANCZOS)
    ban = ban.crop((0, (ban.height - bh) // 3, bw, (ban.height - bh) // 3 + bh))
    ban.save(banner, quality=92, optimize=True)

    # 1.0s silent MP4 bumper — attention flash for posts / walkthrough open
    work = Path(tempfile.mkdtemp(prefix="cg-hero-"))
    frame_path = work / "hero.png"
    composed.convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS).save(frame_path)
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    out_mp4 = SHOW / "campusgrid-hero-thumb.mp4"
    subprocess.run(
        [
            ff,
            "-y",
            "-loop",
            "1",
            "-i",
            str(frame_path),
            "-f",
            "lavfi",
            "-i",
            "anullsrc=channel_layout=stereo:sample_rate=44100",
            "-t",
            "1.0",
            "-c:v",
            "libx264",
            "-tune",
            "stillimage",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-shortest",
            "-movflags",
            "+faststart",
            str(out_mp4),
        ],
        check=True,
        capture_output=True,
    )
    print(f"hero thumb {poster.name} + {out_mp4.name} (1.0s) + banner")


def main() -> None:
    ensure_deps()
    # Do NOT overwrite campus/topology with aerial composites — use live app captures.
    # polish_campus() / polish_topology() kept for emergency only.
    hero_bumper()


if __name__ == "__main__":
    main()
