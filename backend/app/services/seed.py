"""First-boot campus seed.

Production (demo_mode=false): labs, policies, infra, and operator accounts from env.
Demo mode: also loads a fictional student roster for classroom practice.
"""

from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models import entities as m

PEOPLE = [
    "Sara Khan", "Kenji Mori", "Maya Chen", "Noah Ibrahim", "Amina Diallo", "Luca Rossi", "Priya Nair", "Jonah Blake",
    "Leila Haddad", "Hugo Meier", "Noor Siddiqui", "Felix Nguyen", "Hana Suzuki", "Owen Brooks", "Yara Mansour", "Idris Bello",
    "Chloe Martin", "Mateo Silva", "Anika Joshi", "Eli Navarro", "Safia Rahman", "Jonas Keller", "Amara Okonkwo", "Leo Park",
    "Mina Volkov", "Adam Yusuf", "Nina Petrova", "Karim Farsi", "Elena Costa", "Samir Qureshi", "Tara Singh", "Victor Almeida",
    "Lina Berg", "Tariq Saleh", "Fatima Zahra", "Chris Doyle", "Aya Nakamura", "Peter Novak", "Zoya Ahmed", "Henry Cole",
    "Mei Lin", "Yusuf Demir", "Clara Ruiz", "Hassan Ali", "Ruby Evans", "Adeel Shah", "Paola Torres", "Daniel Cho",
    "Sofia Marin", "Jamal Wright",
]


def _mac(kind: int, index: int) -> str:
    bytes_ = [0x02, kind & 255, 0xB1, (index >> 16) & 255, (index >> 8) & 255, index & 255]
    return ":".join(f"{b:02X}" for b in bytes_)


def _email(name: str) -> str:
    return f"{''.join(ch.lower() if ch.isalpha() else '.' for ch in name).strip('.')}@campusgrid.local".replace("..", ".")


def _write_bootstrap_note(path: Path, lines: list[str]) -> None:
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    except OSError:
        # Non-fatal: credentials are also printed once to the API process log.
        pass


def seed_database(db: Session) -> None:
    if db.query(m.User).first():
        return

    settings = get_settings()
    now = datetime.now(timezone.utc)
    policies = [
        m.BandwidthPolicy(id="pol-hack", name="Hackathon fair", download_mbps=20, upload_mbps=8, description="Shared event profile.", guest_vlan=False),
        m.BandwidthPolicy(id="pol-lab", name="Lab standard", download_mbps=10, upload_mbps=4, description="Default teaching-lab profile.", guest_vlan=False),
        m.BandwidthPolicy(id="pol-guest", name="Guest restricted", download_mbps=2, upload_mbps=1, description="Guest VLAN profile.", guest_vlan=True),
        m.BandwidthPolicy(id="pol-burst", name="Workshop burst", download_mbps=30, upload_mbps=10, description="Short workshop profile.", guest_vlan=False),
    ]
    labs = [
        m.Laboratory(id="lab-innovation", name="Innovation Lab", code="INN-01", building="Engineering Block A", floor="2", capacity=40, vlan_id=210, pos_x=-9, pos_y=0, pos_z=-2, default_policy_id="pol-hack", note="Primary event hall."),
        m.Laboratory(id="lab-networks", name="Networks Laboratory", code="NET-02", building="Engineering Block B", floor="1", capacity=32, vlan_id=220, pos_x=8, pos_y=0, pos_z=-3, default_policy_id="pol-lab", note="Teaching lab."),
        m.Laboratory(id="lab-robotics", name="Robotics Workshop", code="ROB-03", building="Research Annex", floor="1", capacity=24, vlan_id=230, pos_x=0.5, pos_y=0, pos_z=8, default_policy_id="pol-burst", note="Workshop bay."),
    ]
    infra = [
        m.NetworkDevice(id="gw-1", name="Campus gateway", kind="gateway", status="online", ip="10.10.0.1", mac=_mac(1, 1), latency_ms=4, packet_loss_pct=0, uptime_pct=99.95),
        m.NetworkDevice(id="fw-1", name="Perimeter firewall", kind="firewall", status="online", ip="10.10.0.2", mac=_mac(1, 2), latency_ms=3, packet_loss_pct=0, uptime_pct=99.9),
        m.NetworkDevice(id="cr-1", name="Core router", kind="core_router", status="online", ip="10.10.1.1", mac=_mac(1, 3), latency_ms=2, packet_loss_pct=0, uptime_pct=99.98),
        m.NetworkDevice(id="sw-inn", name="Innovation switch", kind="switch", lab_id="lab-innovation", status="online", ip="10.10.21.1", mac=_mac(2, 1), latency_ms=2, packet_loss_pct=0.1, uptime_pct=99.2),
        m.NetworkDevice(id="sw-net", name="Networks switch", kind="switch", lab_id="lab-networks", status="online", ip="10.10.22.1", mac=_mac(2, 2), latency_ms=3, packet_loss_pct=0, uptime_pct=99.4),
        m.NetworkDevice(id="sw-rob", name="Robotics switch", kind="switch", lab_id="lab-robotics", status="online", ip="10.10.23.1", mac=_mac(2, 3), latency_ms=6, packet_loss_pct=0.4, uptime_pct=97.1),
        m.NetworkDevice(id="ap-inn-1", name="INN-AP-01", kind="access_point", lab_id="lab-innovation", status="online", ip="10.10.21.11", mac=_mac(3, 1), latency_ms=8, packet_loss_pct=0.2, uptime_pct=99.1),
        m.NetworkDevice(id="ap-inn-2", name="INN-AP-02", kind="access_point", lab_id="lab-innovation", status="online", ip="10.10.21.12", mac=_mac(3, 2), latency_ms=9, packet_loss_pct=0.3, uptime_pct=98.6),
        m.NetworkDevice(id="ap-net-1", name="NET-AP-01", kind="access_point", lab_id="lab-networks", status="online", ip="10.10.22.11", mac=_mac(3, 3), latency_ms=7, packet_loss_pct=0.1, uptime_pct=99.4),
        m.NetworkDevice(id="ap-net-2", name="NET-AP-02", kind="access_point", lab_id="lab-networks", status="online", ip="10.10.22.12", mac=_mac(3, 4), latency_ms=11, packet_loss_pct=0.5, uptime_pct=98.2),
        m.NetworkDevice(id="ap-rob-1", name="ROB-AP-01", kind="access_point", lab_id="lab-robotics", status="offline", ip="10.10.23.11", mac=_mac(3, 5), latency_ms=0, packet_loss_pct=100, uptime_pct=0),
    ]

    admin_email = settings.admin_email.strip().lower()
    admin_password = settings.admin_password
    lab_email = settings.lab_incharge_email.strip().lower()
    lab_password = settings.lab_incharge_password

    users: list[m.User] = [
        m.User(
            id="user-admin",
            name=settings.admin_name.strip() or "CampusGrid Admin",
            email=admin_email,
            role="super_admin",
            password_hash=hash_password(admin_password),
            active=True,
            lab_ids="lab-innovation,lab-networks,lab-robotics",
            created_at=now - timedelta(days=1),
        ),
        m.User(
            id="user-lab",
            name=settings.lab_incharge_name.strip() or "Lab Incharge",
            email=lab_email,
            role="lab_incharge",
            password_hash=hash_password(lab_password),
            active=True,
            lab_ids="lab-innovation,lab-networks",
            created_at=now - timedelta(days=1),
        ),
    ]

    devices: list[m.RegisteredDevice] = []
    sessions: list[m.NetworkSession] = []
    events: list[m.UniEvent] = []
    participants: list[m.EventParticipant] = []
    alerts: list[m.NetworkAlert] = [
        m.NetworkAlert(
            id=str(uuid4()),
            severity="info",
            title="CampusGrid ready",
            detail="Sign in with the bootstrap admin account, create students, then approve devices.",
            simulated=True,
        ),
        m.NetworkAlert(
            id=str(uuid4()),
            severity="warning",
            title="Robotics AP offline",
            detail="ROB-AP-01 reports offline. Bring it online from Monitoring when ready.",
            lab_id="lab-robotics",
            simulated=True,
        ),
    ]
    audits = [
        m.AuditLog(id=str(uuid4()), actor="System", action="Seeded campus", target=settings.institution_name, at=now),
    ]

    if settings.demo_mode:
        student_hash = hash_password("StudentDemo!123")
        for i, name in enumerate(PEOPLE, start=1):
            users.append(
                m.User(
                    id=f"student-{i}",
                    name=name,
                    email=_email(name),
                    role="student",
                    student_id=f"NB{2026000 + i}",
                    password_hash=student_hash,
                    active=True,
                    lab_ids="",
                    created_at=now - timedelta(days=20) + timedelta(hours=i),
                )
            )
        lab_keys = ["lab-innovation", "lab-networks", "lab-robotics"]
        for i in range(1, 49):
            owner = next(u for u in users if u.id == f"student-{i}")
            lab_id = lab_keys[(i - 1) % 3]
            if i <= 8:
                approval = "pending"
            elif i in (9, 10):
                approval = "rejected"
            elif i in (11, 12):
                approval = "revoked"
            else:
                approval = "approved"
            dtype = ["laptop", "phone", "tablet"][i % 3]
            device = m.RegisteredDevice(
                id=f"dev-{i}",
                owner_id=owner.id,
                student_name=owner.name,
                student_id=owner.student_id or "",
                email=owner.email,
                device_name=f"{owner.name.split()[0]}'s {dtype}",
                device_type=dtype,
                mac=_mac(4, i),
                lab_id=lab_id,
                registered_at=now - timedelta(days=10) + timedelta(hours=i),
                approval=approval,
                connection="offline",
                policy_id="pol-lab" if approval == "approved" else None,
                reject_reason="Incomplete roster match" if approval == "rejected" else None,
            )
            if approval == "approved" and i % 3 != 0 and lab_id != "lab-robotics":
                device.connection = "online"
                device.ip = f"10.{210 if lab_id.endswith('innovation') else 220}.1.{80 + (i % 50)}"
                device.access_expires_at = now + timedelta(hours=6)
                sessions.append(
                    m.NetworkSession(
                        id=f"ses-{i}",
                        device_id=device.id,
                        lab_id=lab_id,
                        user_id=owner.id,
                        policy_id="pol-hack" if lab_id == "lab-innovation" else "pol-lab",
                        started_at=now - timedelta(hours=2),
                        expires_at=now + timedelta(hours=6),
                        status="active",
                        upload_mbps=2.4,
                        download_mbps=8.5,
                        provisioning="simulated",
                    )
                )
            devices.append(device)
        events = [
            m.UniEvent(id="evt-hack", name="Campus Hackathon", description="Weekend build sprint with temporary lab internet.", lab_id="lab-innovation", start=now - timedelta(hours=2), end=now + timedelta(hours=22), max_participants=60, max_devices_per_participant=2, access_hours=12, policy_id="pol-hack", status="live"),
            m.UniEvent(id="evt-wifi", name="Wireless Workshop", description="Hands-on AP and captive portal lab.", lab_id="lab-networks", start=now + timedelta(days=2), end=now + timedelta(days=2, hours=6), max_participants=32, max_devices_per_participant=1, access_hours=6, policy_id="pol-lab", status="scheduled"),
            m.UniEvent(id="evt-robot", name="Robotics Open Night", description="Guest VLAN demo for visitors.", lab_id="lab-robotics", start=now - timedelta(days=5), end=now - timedelta(days=4), max_participants=24, max_devices_per_participant=1, access_hours=4, policy_id="pol-guest", status="ended"),
        ]
        participants = [
            m.EventParticipant(id=str(uuid4()), event_id="evt-hack", name="Sara Khan", email=_email("Sara Khan"), student_id="NB2026001", device_mac=_mac(4, 1), status="approved", user_id="student-1"),
            m.EventParticipant(id=str(uuid4()), event_id="evt-hack", name="Owen Brooks", email=_email("Owen Brooks"), student_id="NB2026014", device_mac=_mac(4, 14), status="approved", user_id="student-14"),
            m.EventParticipant(id=str(uuid4()), event_id="evt-wifi", name="Maya Chen", email=_email("Maya Chen"), student_id="NB2026003", status="registered", user_id="student-3"),
        ]

    db.add_all(policies + labs + infra + users + devices + sessions + events + participants + alerts + audits)
    db.add(m.Institution(name=settings.institution_name, uplink_mbps=settings.uplink_mbps))
    db.commit()

    note_lines = [
        "CampusGrid first-boot credentials",
        "================================",
        f"Institution: {settings.institution_name}",
        f"Super admin: {admin_email}",
        f"Password:    {admin_password}",
        f"Lab incharge: {lab_email}",
        f"Password:     {lab_password}",
        "",
        "Change these in .env before any public deploy, then wipe the database volume and restart.",
        "Demo student roster passwords (only when DEMO_MODE=true): StudentDemo!123",
    ]
    _write_bootstrap_note(Path("data") / "BOOTSTRAP.txt", note_lines)
    print("\n".join(["", *note_lines, ""]), flush=True)
