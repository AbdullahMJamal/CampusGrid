<p align="center">
  <img src="docs/readme/campusgrid-hero-banner.jpg" alt="CampusGrid — Temporary campus internet, made visible." width="100%" />
</p>

<p align="center">
  <strong>Campus lab-network operations for hackathons, workshops, and teaching labs.</strong><br/>
  Students request access. Staff approve. Timed sessions show up on a 3D campus desk.
</p>

<p align="center">
  <a href="https://github.com/AbdullahMJamal/CampusGrid"><img src="https://img.shields.io/badge/GitHub-CampusGrid-14241c?style=for-the-badge&logo=github" alt="GitHub" /></a>
  <a href="docs/showcase/campusgrid-product-demo.mp4"><img src="https://img.shields.io/badge/Watch-Full_demo_MP4-2D6A4F?style=for-the-badge" alt="Full demo MP4" /></a>
  <img src="https://img.shields.io/badge/Next.js-black?style=for-the-badge&logo=nextdotjs" alt="Next.js" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Postgres-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="Postgres" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/R3F-3D_campus-2D6A4F?style=for-the-badge" alt="React Three Fiber" />
</p>

<p align="center">
  <a href="#watch-campusgrid"><b>Watch demo</b></a>
  ·
  <a href="docs/showcase/campusgrid-product-demo.mp4"><b>Full MP4</b></a>
  ·
  <a href="#-product-gallery">Gallery</a>
  ·
  <a href="#-3-minute-demo">3-min path</a>
  ·
  <a href="#-quick-start">Quick start</a>
  ·
  <a href="#-architecture">Architecture</a>
  ·
  <a href="PROJECT.md">Product</a>
  ·
  <a href="docs/social/SOCIAL_KIT.md">Social kit</a>
</p>

---

## Watch CampusGrid

Product tour — **GIF autoplays here** (GitHub will not reliably autoplay MP4 on the repo front page). Full walkthrough is continuous voiceover over the real product screens (same pattern as a sellable ops-desk demo).

<p align="center">
  <img src="docs/showcase/campusgrid-product-tour.gif" alt="CampusGrid product tour — portal, command, approvals, devices, events, live traffic" width="900" />
</p>

<p align="center">
  <a href="docs/showcase/campusgrid-product-demo.mp4"><b>▶ Full walkthrough (~86s · 1s hero + voiced)</b></a>
  ·
  <a href="docs/showcase/campusgrid-elevator.mp4"><b>30s elevator</b></a>
  ·
  <a href="docs/showcase/campusgrid-hero-thumb.mp4"><b>1s hero only</b></a>
  ·
  <a href="docs/social/SOCIAL_KIT.md">Social post kit</a>
</p>

<p align="center">
  <sub>Landing → sign-in → signup → Command → Approvals → Devices → Events → Live traffic → Campus → Topology</sub>
</p>

---

## Why CampusGrid

Campuses run labs, workshops, and hackathons where people need **short-lived network access**. That often means spreadsheets, chat threads of MAC addresses, and opaque admin tools — with no shared picture of who is online where.

**CampusGrid** is a full operations desk:

| Principle | What it means |
| --- | --- |
| **Students request** | Sign up, register a device MAC, pick a lab |
| **Staff approve** | Lab Incharge / Super Admin grant or reject access |
| **Sessions expire** | Timed bandwidth policies, revoke when done |
| **Visibility in 3D** | Command, campus map, topology, and live traffic update together |
| **Safe to demo** | Mock network provider by default — no physical APs touched |

---

## Product gallery

### Guest access portal

Guest access landing — guest pass path, student sign-in, and how-it-works over the campus hero.

<p align="center">
  <img src="docs/readme/01-landing.png" alt="CampusGrid guest access landing portal" width="900" />
</p>

### Sign in

Same desk for students and operators — sample accounts in demo mode, JWT accounts when the API is live.

<p align="center">
  <img src="docs/readme/03-login.png" alt="CampusGrid sign-in screen" width="900" />
</p>

### Create student account

Step 1 of onboarding — create a sample student, then sign in and register a device.

<p align="center">
  <img src="docs/readme/04-signup.png" alt="CampusGrid student signup" width="900" />
</p>

### Command Center — product main showcase

Super Admin ops home: role hierarchy, campus metrics, device approvals pie, and lab utilization.

<p align="center">
  <img src="docs/readme/05-command.png" alt="CampusGrid Command Center — main product showcase" width="900" />
</p>

### Approval Center

Approve temporary internet sessions. Mock provider simulates the radio change — physical APs stay untouched.

<p align="center">
  <img src="docs/readme/09-approvals.png" alt="CampusGrid Approval Center with pending device" width="900" />
</p>

### Device registry

MAC addresses bind hardware after identity is verified. Filter by approval and laboratory.

<p align="center">
  <img src="docs/readme/10-devices.png" alt="CampusGrid device registry table" width="900" />
</p>

### Events

Hackathons, workshops, and competitions get temporary network access windows.

<p align="center">
  <img src="docs/readme/11-events.png" alt="CampusGrid events board for workshops and campus competitions" width="900" />
</p>

### Live traffic

Campus bandwidth, clients, and session load — updates with the demo ticker.

<p align="center">
  <img src="docs/readme/08-live-traffic.png" alt="CampusGrid live traffic desk and timeline chart" width="900" />
</p>

### Smart Campus

3D campus desk with simulator controls — pause ticks, inject load, flip radios for a focused lab.

<p align="center">
  <img src="docs/readme/06-campus.png" alt="CampusGrid Smart Campus operations desk" width="900" />
</p>

### Network topology

Gateway → firewall → core → switches → access points → endpoints.

<p align="center">
  <img src="docs/readme/07-topology.png" alt="CampusGrid network topology desk" width="900" />
</p>

---

## 3-minute demo

Prefer video? Play the [full walkthrough](docs/showcase/campusgrid-product-demo.mp4) (~80s) or the [elevator cut](docs/showcase/campusgrid-elevator.mp4) (~25s).

Live click path (`npm run dev` or Docker wake):

1. **Landing** — open the guest access portal; skim guest pass vs student ID.
2. **Create account** → **Sign in** as a student (or unlock a **demo staff desk** with `OPEN DESK`).
3. **Devices** — register a MAC for a laboratory.
4. As Lab Incharge / Super Admin → **Approvals** — approve and start a timed session.
5. Open **Command**, **Smart Campus**, **Topology**, and **Live Traffic** — watch state update.

Social captions + clip guide: [docs/social/SOCIAL_KIT.md](docs/social/SOCIAL_KIT.md)

---

## Roles

| Role | How to enter | Capabilities |
| --- | --- | --- |
| **Super Admin** | Bootstrap email/password from `.env` | Campus-wide ops, users, policies, labs, reseed |
| **Lab Incharge** | Bootstrap lab account or create under Users | Approve devices in assigned labs, events, monitoring |
| **Student** | Landing → Create account → Sign in | Register devices, join events, view own sessions |

### First-boot accounts (change before any public deploy)

```text
Super Admin   admin@campusgrid.local     ChangeMeNow!123
Lab Incharge  lab@campusgrid.local       ChangeMeNow!123
```

Also printed once in `docker compose logs api` and under the API `data/BOOTSTRAP.txt` volume on first seed.

---

## Architecture

```text
Browser (Next.js · R3F · Zustand)
        │
        ▼
   nginx :8088  ──── /api/* ────▶  FastAPI :8000  ────▶  Postgres
```

**Hard rules**

1. Physical APs are never contacted unless `NETWORK_PROVIDER=live` and you ship a controller adapter.
2. Browser-only demo mode is a **simulator** — not a university Wi‑Fi or identity portal.
3. Rotate every password and `SECRET_KEY` before customer or public handoff.

Details: [PROJECT.md](PROJECT.md)

---

## Stack

| Layer | Tech |
| --- | --- |
| Web | Next.js · React · TypeScript · Tailwind · Framer Motion · R3F |
| API | FastAPI · SQLAlchemy · Pydantic · JWT · bcrypt |
| Data | Postgres 16 (Docker) · SQLite (local API) |
| Ops | Docker Compose · wake scripts (Windows / macOS / Linux) |

---

## Quick start

### Windows (recommended)

```powershell
cd C:\Users\Abdul\Desktop\CampusGrid
copy .env.example .env
# Edit .env — strong POSTGRES_PASSWORD, SECRET_KEY, ADMIN_PASSWORD
powershell -ExecutionPolicy Bypass -File .\scripts\wake.ps1
```

Or double-click `scripts\wake.bat`. Open **http://127.0.0.1:8088**

```powershell
docker compose down
```

### macOS / Linux

```bash
cd CampusGrid
cp .env.example .env
# Edit secrets in .env
chmod +x scripts/wake.sh
./scripts/wake.sh
```

Open **http://127.0.0.1:8088**

### Local UI only (browser demo store)

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:4317**

### API + UI

```bash
# Terminal 1
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2
NEXT_PUBLIC_DATA_SOURCE=api NEXT_PUBLIC_API_URL=http://127.0.0.1:8000 npm run dev
```

---

## Configuration

Copy `.env.example` → `.env` before first wake-up.

| Variable | Purpose |
| --- | --- |
| `POSTGRES_PASSWORD` | Database password (required for Compose) |
| `SECRET_KEY` | JWT signing key (required; long random string) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First Super Admin |
| `LAB_INCHARGE_EMAIL` / `LAB_INCHARGE_PASSWORD` | First Lab Incharge |
| `INSTITUTION_NAME` | Display name seeded into the campus |
| `DEMO_MODE` | `false` for production seed; `true` adds a practice roster |
| `NETWORK_PROVIDER` | `mock` (default) or `live` |
| `WEB_PORT` | Host port for the web UI (default `8088`) |

---

## What is real vs demo

| | |
| --- | --- |
| **Real (Docker)** | Next.js UI, FastAPI JWT auth, Postgres, device approvals, sessions, events, mock provisioning |
| **Demo / simulator** | Browser-only Zustand store, landing staff desks (`OPEN DESK`), fictional sample accounts |
| **Roadmap** | Live AP / controller adapter under `NETWORK_PROVIDER=live` |

---

## Docs

| Doc | Purpose |
| --- | --- |
| [PROJECT.md](PROJECT.md) | Product overview & screen map |
| [docs/social/SOCIAL_KIT.md](docs/social/SOCIAL_KIT.md) | Social captions · clip lengths · media to attach |
| [docs/SHOWCASE.md](docs/SHOWCASE.md) | Demo video · GIF · capture notes |
| [docs/readme/](docs/readme/) | Screenshots used above |
| [docs/showcase/](docs/showcase/) | Product-tour GIF + **voiced MP4** |

---

## Security checklist

1. **Rotate** every password and `SECRET_KEY` in `.env`.
2. Never ship defaults like `ChangeMeNow!123` on a public host.
3. Keep `DEMO_MODE=false` for real campuses unless you want the practice roster.
4. After changing bootstrap credentials, wipe the Postgres volume and re-seed (`docker compose down -v` then wake again).
5. Keep the network provider on **mock** until a live adapter is implemented and audited.

---

<p align="center">
  <img src="docs/readme/mark.svg" alt="CampusGrid mark" width="56" /><br/>
  <sub><b>Temporary campus internet, made visible.</b></sub>
</p>

<p align="center">
  <sub>
    Maintainer · <a href="https://github.com/AbdullahMJamal">Abdullah M. Jamal</a>
    ·
    <a href="https://github.com/AbdullahMJamal/CampusGrid">github.com/AbdullahMJamal/CampusGrid</a>
  </sub>
</p>

<p align="center">
  <sub>
    Use and brand CampusGrid for your own campus, classroom, or commercial handoff.
    Sample names and accounts in demo mode are fictional unless you set
    <code>INSTITUTION_NAME</code> in <code>.env</code>.
  </sub>
</p>
