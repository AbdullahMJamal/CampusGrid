# CampusGrid — Product showcase

**Temporary campus internet, made visible.**

Sellable walkthrough assets for the GitHub front page, social posts, and live demos — beat-aligned voiceover over real product screens.

## Artifacts

| File | Purpose |
| --- | --- |
| [showcase/campusgrid-product-demo.mp4](showcase/campusgrid-product-demo.mp4) | Canonical full walkthrough + 1s hero bumper + VO captions |
| [showcase/campusgrid-product-tour.gif](showcase/campusgrid-product-tour.gif) | Autoplays in the README |
| [showcase/campusgrid-elevator.mp4](showcase/campusgrid-elevator.mp4) | Short elevator cut |
| [showcase/campusgrid-elevator.gif](showcase/campusgrid-elevator.gif) | Short GIF loop |
| [showcase/campusgrid-hero-thumb.mp4](showcase/campusgrid-hero-thumb.mp4) | **1.0s** hero bumper for social / embeds |
| [showcase/campusgrid-hero-thumb.jpg](showcase/campusgrid-hero-thumb.jpg) | Poster / thumbnail still |
| [showcase/script_beats.json](showcase/script_beats.json) | Full beat script (screen + VO) |
| [showcase/script_elevator_beats.json](showcase/script_elevator_beats.json) | Elevator beat script |
| [readme/](readme/) | Still gallery used in README |
| [social/SOCIAL_KIT.md](social/SOCIAL_KIT.md) | Captions and clip guide |

## What is real vs demo (say this)

- **Real product surface:** Next.js ops desk, role hierarchy, device registry, approvals, events, live traffic charts, topology / campus screens.
- **Simulator by default:** Mock network provider — no physical APs are touched.
- **Docker path:** FastAPI + Postgres + JWT when woken with Compose.

## Timed voiceover

Spoken lines match [script_beats.json](script_beats.json). Each beat’s VO length drives that screen’s hold.

| Beat | Screen | Caption idea |
| --- | --- | --- |
| Open | Landing | Secure Wi‑Fi blocks outsiders |
| Path | Login / Signup | Request temporary internet access |
| Ops | Command | Who is pending / online |
| Approve | Approvals | Timed internet sessions |
| Bind | Devices / Events / Live | Registry · windows · load |
| See | Campus map | Temporary Wi‑Fi visible on the map |
| Close | 3D topology | Temporary campus internet — made visible |

## Rebuild

```bash
# Capture stills (app on :4317) — campus map + topology 3D isometric
PYTHONPATH=/tmp/cg-media-pkgs python3 scripts/build_product_tour.py

# Hero bumper + beat-aligned VO MP4/GIF
PYTHONPATH=/tmp/cg-media-pkgs python3 scripts/polish_showcase_frames.py
PYTHONPATH=/tmp/cg-media-pkgs python3 scripts/buildathon_video.py
```

## Seed a staff desk for screenshots

Open `/desk.html?as=user-admin&next=/` (demo mode only) to persist `campusgrid-session` and land on Command.
