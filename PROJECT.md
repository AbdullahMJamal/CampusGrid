# CampusGrid — Product Overview

This document explains **what CampusGrid is**, **how it works**, and **what each part of the product does**.

---

## 1. What problem does it solve?

Campuses often need **temporary internet** for:

- Lab classes  
- Hackathons and workshops  
- Guest teams  

In a real operations desk that means: identity → device MAC → staff approval → time-limited access → monitoring.

**CampusGrid** delivers that workflow as a full software product:

- A **production stack** (Docker: web + API + Postgres) with real accounts and JWT auth  
- A **browser simulator mode** for teaching and demos without the API  

Approvals use a **mock network provider** by default so you can run and sell the product without physical access points. A live provider can be plugged in later.

Institution naming comes from configuration (`INSTITUTION_NAME`) — sample branding unless you set your own.

---

## 2. End-to-end flow

```text
Landing (guest access portal)
    │
    ├── Guest / student signup  →  Sign in  →  Register device  →  Wait for approval
    │
    └── Operator sign-in (Super Admin / Lab Incharge)
            │
            └── Approvals → grant temporary internet access
                    │
                    └── Command / Campus / Topology / Monitoring update
```

1. A **student** creates an account and registers a device (name + MAC + lab).  
2. A **lab incharge** or **super admin** opens Approvals and approves (or rejects).  
3. The system starts a **session** with a bandwidth policy and expiry.  
4. Dashboards and the 3D campus reflect the active state.

With the default mock provider, no physical AP is reconfigured.

---

## 3. Roles

| Role | How you enter (Docker / API mode) | What you do |
|------|-----------------------------------|-------------|
| **Student** | Create account → Sign in | Register devices, see own sessions, join events |
| **Lab Incharge** | Bootstrap lab account or Users desk | Approve devices in assigned labs, run events, watch lab health |
| **Super Admin** | Bootstrap admin from `.env` | Campus-wide view, people, policies, security, reseed |

In **browser-only demo mode** (no API), staff desks can be unlocked from the landing page for classroom practice. That path is intentionally separate from production JWT auth.

---

## 4. Main screens

### Public / auth

| Page | Purpose |
|------|---------|
| **Landing** | Guest access portal over the campus hero — guest pass path, student sign-in, how-it-works |
| **Sign up** | Create a student account |
| **Sign in** | Password sign-in for students and operators |
| **Join event** | Participant registration for a specific event |

### After sign-in (operations desk)

**Operate**

- **Command** — Role home dashboard  
- **Smart campus** — Interactive 3D campus  
- **Topology** — Gateway → firewall → core → switches → APs → endpoints  

**Access**

- **Labs** — Laboratory records and defaults  
- **Devices** — Registry and ownership  
- **Approvals** — Pending queue  
- **Events** — Workshops / hackathons  

**Observe**

- **Monitoring** — Infrastructure health  
- **Live traffic** — Session load views  
- **Bandwidth** — Policies  
- **Security** — Alerts and audit trail  
- **Reports** — Summary views  

**Admin**

- **Users** — Staff and account controls (Super Admin)  
- **Settings** — Institution / guide / simulation controls  

---

## 5. Two run modes

| Mode | How | Data |
|------|-----|------|
| **Production (Docker)** | `scripts/wake.*` | Postgres + JWT API; UI uses `VITE_DATA_SOURCE=api` |
| **Browser demo** | `npm run dev` without API flags | Local Zustand + demo seed; practice only |

See [README.md](./README.md) for wake-up and configuration.

---

## 6. What is simulated vs real

| Real in Docker mode | Simulated by default |
|---------------------|----------------------|
| Accounts, passwords (hashed), JWT sessions | Physical AP / controller changes |
| Devices, approvals, events in the database | Live radio telemetry from campus gear |
| Role-scoped API bootstrap payload | “Online” status from a real WLAN controller |

Set `NETWORK_PROVIDER=live` only after you implement and verify a real adapter.

---

## 7. Stack summary

- **Frontend:** React, Vite, TypeScript, Tailwind, R3F, Zustand, Framer Motion  
- **Backend:** FastAPI, SQLAlchemy, JWT, bcrypt  
- **Runtime:** Docker Compose (Postgres + API + nginx)
