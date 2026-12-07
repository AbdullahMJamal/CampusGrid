from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, lab_ids_of, require_roles, user_out
from app.core.config import get_settings
from app.core.database import SessionLocal, get_db
from app.core.security import create_access_token, decode_token, hash_password, verify_password
from app.models import entities as m
from app.schemas.api import (
    ApproveIn,
    DeviceIn,
    EventIn,
    LabPatch,
    LoginIn,
    ParticipantIn,
    PolicyIn,
    RegisterStudentIn,
    RejectIn,
    StaffIn,
)
from app.services.network import get_provider
from app.services.ws_hub import hub

router = APIRouter()
settings = get_settings()
provider = get_provider(settings.network_provider)


def normalize_mac(value: str) -> str | None:
    hex_only = "".join(ch for ch in value.lower() if ch in "0123456789abcdef")
    if len(hex_only) != 12:
        return None
    return ":".join(hex_only[i : i + 2] for i in range(0, 12, 2)).upper()


def audit(db: Session, actor: str, action: str, target: str) -> None:
    db.add(m.AuditLog(id=str(uuid4()), actor=actor, action=action, target=target))


def provision(db: Session, result: dict) -> None:
    db.add(
        m.ProvisionRecord(
            id=str(uuid4()),
            operation=result.get("operation", "status"),
            provider=result.get("provider", "mock"),
            detail=result.get("message", ""),
            device_mac=result.get("device_mac"),
            physical_change=False,
        )
    )


def can_manage_lab(user: m.User, lab_id: str) -> None:
    if user.role == "student":
        raise HTTPException(403, "Students cannot change laboratory access.")
    if user.role == "lab_incharge" and lab_id not in lab_ids_of(user):
        raise HTTPException(403, "That laboratory is outside your assignment.")


@router.get("/health")
def health():
    return {"ok": True, "demo_mode": settings.demo_mode, "provider": settings.network_provider}


@router.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(m.User).filter(m.User.email == body.email.lower()).first()
    if not user or not user.active or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Email or password does not match an active account.")
    audit(db, user.name, "Signed in", settings.app_name)
    db.commit()
    token = create_access_token(user.id, {"role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user_out(user)}


@router.post("/auth/register")
def register(body: RegisterStudentIn, db: Session = Depends(get_db)):
    if db.query(m.User).filter(m.User.email == body.email.lower()).first():
        raise HTTPException(400, "That email is already registered.")
    user = m.User(
        id=f"student-{uuid4().hex[:8]}",
        name=body.name.strip(),
        email=body.email.lower(),
        role="student",
        student_id=body.student_id.strip().upper(),
        password_hash=hash_password(body.password),
        active=True,
        lab_ids="",
    )
    db.add(user)
    audit(db, user.name, "Registered a student account", user.email)
    db.commit()
    token = create_access_token(user.id, {"role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user_out(user)}


@router.get("/auth/me")
def me(user: m.User = Depends(get_current_user)):
    return user_out(user)


@router.get("/dashboard")
def dashboard(user: m.User = Depends(get_current_user), db: Session = Depends(get_db)):
    labs = db.query(m.Laboratory).all()
    if user.role == "lab_incharge":
        allowed = set(lab_ids_of(user))
        labs = [lab for lab in labs if lab.id in allowed]
    lab_set = {lab.id for lab in labs}
    devices = db.query(m.RegisteredDevice).all()
    if lab_set and user.role != "super_admin":
        devices = [d for d in devices if d.lab_id in lab_set]
    sessions = db.query(m.NetworkSession).filter(m.NetworkSession.status == "active").all()
    if user.role != "super_admin":
        sessions = [s for s in sessions if s.lab_id in lab_set]
    infra = db.query(m.NetworkDevice).all()
    aps = [n for n in infra if n.kind == "access_point" and (user.role == "super_admin" or n.lab_id in lab_set)]
    events = db.query(m.UniEvent).filter(m.UniEvent.status == "live").all()
    if user.role != "super_admin":
        events = [e for e in events if e.lab_id in lab_set]
    alerts = db.query(m.NetworkAlert).filter(m.NetworkAlert.acknowledged.is_(False)).count()
    inst = db.query(m.Institution).first()
    downlink = sum(s.download_mbps for s in sessions)
    uplink = sum(s.upload_mbps for s in sessions)
    capacity = inst.uplink_mbps if inst else 1000
    online_pool = [n for n in infra if n.status != "offline"]
    uptime = sum(n.uptime_pct for n in online_pool) / len(online_pool) if online_pool else 0
    return {
        "students": db.query(m.User).filter(m.User.role == "student", m.User.active.is_(True)).count() if user.role == "super_admin" else len({d.owner_id for d in devices}),
        "connected_devices": len(sessions),
        "active_labs": len({lab.id for lab in labs if any(a.lab_id == lab.id and a.status == "online" for a in aps)}),
        "online_access_points": len([a for a in aps if a.status == "online"]),
        "uptime_pct": round(uptime, 2),
        "downlink_mbps": round(downlink, 2),
        "uplink_used_mbps": round(uplink, 2),
        "utilization_pct": round(((downlink + uplink) / max(capacity, 1)) * 100, 2),
        "pending_approvals": len([d for d in devices if d.approval == "pending"]),
        "active_events": len(events),
        "open_alerts": alerts,
        "source": "simulated",
        "institution": inst.name if inst else "Northbridge University",
        "uplink_mbps": capacity,
    }


@router.get("/bootstrap")
def bootstrap(user: m.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Role-scoped demo snapshot for the SPA (no password hashes, no full user directory for students)."""
    inst = db.query(m.Institution).first()
    allowed_labs = set(lab_ids_of(user)) if user.role == "lab_incharge" else None

    def lab_in_scope(lab_id: str | None) -> bool:
        if allowed_labs is None:
            return True
        return bool(lab_id and lab_id in allowed_labs)

    all_labs = db.query(m.Laboratory).all()
    labs_out = [
        {
            "id": r.id,
            "name": r.name,
            "code": r.code,
            "building": r.building,
            "floor": r.floor,
            "capacity": r.capacity,
            "vlanId": r.vlan_id,
            "position": [r.pos_x, r.pos_y, r.pos_z],
            "defaultPolicyId": r.default_policy_id,
            "note": r.note,
        }
        for r in all_labs
        if user.role == "super_admin" or user.role == "student" or lab_in_scope(r.id)
    ]

    devices_q = db.query(m.RegisteredDevice).all()
    if user.role == "student":
        devices_q = [d for d in devices_q if d.owner_id == user.id]
    elif user.role == "lab_incharge":
        devices_q = [d for d in devices_q if lab_in_scope(d.lab_id)]

    if user.role == "super_admin":
        users_out = [user_out(u) for u in db.query(m.User).all()]
    elif user.role == "lab_incharge":
        # Only self + students who already have devices in assigned labs (no campus-wide directory).
        scoped_owner_ids = {d.owner_id for d in devices_q}
        users_out = [
            user_out(u)
            for u in db.query(m.User).all()
            if u.id == user.id or (u.role == "student" and u.active and u.id in scoped_owner_ids)
        ]
    else:
        users_out = [user_out(user)]

    sessions_q = db.query(m.NetworkSession).all()
    if user.role == "student":
        sessions_q = [s for s in sessions_q if s.user_id == user.id]
    elif user.role == "lab_incharge":
        sessions_q = [s for s in sessions_q if lab_in_scope(s.lab_id)]

    events_q = db.query(m.UniEvent).all()
    if user.role == "lab_incharge":
        events_q = [e for e in events_q if lab_in_scope(e.lab_id)]

    event_ids = {e.id for e in events_q}
    participants_q = db.query(m.EventParticipant).all()
    if user.role == "student":
        participants_q = [p for p in participants_q if p.user_id == user.id or p.email == user.email]
    elif user.role == "lab_incharge":
        participants_q = [p for p in participants_q if p.event_id in event_ids]

    infra_q = db.query(m.NetworkDevice).all()
    if user.role == "lab_incharge":
        infra_q = [n for n in infra_q if n.lab_id is None or lab_in_scope(n.lab_id)]
    elif user.role == "student":
        # Campus map needs AP health, not management of core gear details.
        infra_q = [n for n in infra_q if n.lab_id is not None]

    alerts_q = db.query(m.NetworkAlert).order_by(m.NetworkAlert.created_at.desc()).limit(40).all()
    if user.role == "lab_incharge":
        alerts_q = [a for a in alerts_q if a.lab_id is None or lab_in_scope(a.lab_id)]
    elif user.role == "student":
        alerts_q = []

    audits_out: list[dict] = []
    provisions_out: list[dict] = []
    if user.role == "super_admin":
        audits_out = [
            {"id": a.id, "actor": a.actor, "action": a.action, "target": a.target, "at": a.at}
            for a in db.query(m.AuditLog).order_by(m.AuditLog.at.desc()).limit(80)
        ]
        provisions_out = [
            {
                "id": p.id,
                "at": p.at,
                "operation": p.operation,
                "provider": p.provider,
                "detail": p.detail,
                "deviceMac": p.device_mac,
                "physicalChange": False,
            }
            for p in db.query(m.ProvisionRecord).order_by(m.ProvisionRecord.at.desc()).limit(80)
        ]
    elif user.role == "lab_incharge":
        audits_out = [
            {"id": a.id, "actor": a.actor, "action": a.action, "target": a.target, "at": a.at}
            for a in db.query(m.AuditLog).order_by(m.AuditLog.at.desc()).limit(40)
            if a.actor == user.name
        ]

    return {
        "institution": inst.name if inst else "Northbridge University",
        "uplinkMbps": inst.uplink_mbps if inst else 1000,
        "me": user_out(user),
        "users": users_out,
        "labs": labs_out,
        "infra": [
            {
                "id": n.id,
                "name": n.name,
                "kind": n.kind,
                "labId": n.lab_id,
                "status": n.status,
                "ip": n.ip if user.role != "student" else None,
                "mac": n.mac if user.role != "student" else None,
                "latencyMs": n.latency_ms,
                "packetLossPct": n.packet_loss_pct,
                "uptimePct": n.uptime_pct,
                "telemetry": "simulated",
            }
            for n in infra_q
        ],
        "devices": [
            {
                "id": d.id,
                "ownerId": d.owner_id,
                "studentName": d.student_name,
                "studentId": d.student_id,
                "email": d.email,
                "deviceName": d.device_name,
                "deviceType": d.device_type,
                "mac": d.mac,
                "ip": d.ip,
                "labId": d.lab_id,
                "registeredAt": d.registered_at,
                "approval": d.approval,
                "connection": d.connection,
                "policyId": d.policy_id,
                "accessExpiresAt": d.access_expires_at,
                "rejectReason": d.reject_reason,
            }
            for d in devices_q
        ],
        "sessions": [
            {
                "id": s.id,
                "deviceId": s.device_id,
                "labId": s.lab_id,
                "eventId": s.event_id,
                "userId": s.user_id,
                "policyId": s.policy_id,
                "startedAt": s.started_at,
                "expiresAt": s.expires_at,
                "status": s.status,
                "uploadMbps": s.upload_mbps,
                "downloadMbps": s.download_mbps,
                "provisioning": "simulated",
            }
            for s in sessions_q
        ],
        "events": [
            {
                "id": e.id,
                "name": e.name,
                "description": e.description,
                "labId": e.lab_id,
                "start": e.start,
                "end": e.end,
                "maxParticipants": e.max_participants,
                "maxDevicesPerParticipant": e.max_devices_per_participant,
                "accessHours": e.access_hours,
                "policyId": e.policy_id,
                "status": e.status,
            }
            for e in events_q
        ],
        "participants": [
            {
                "id": p.id,
                "eventId": p.event_id,
                "name": p.name,
                "email": p.email,
                "studentId": p.student_id,
                "deviceMac": p.device_mac,
                "status": p.status,
                "userId": p.user_id,
                "sessionId": p.session_id,
            }
            for p in participants_q
        ],
        "policies": [
            {
                "id": p.id,
                "name": p.name,
                "downloadMbps": p.download_mbps,
                "uploadMbps": p.upload_mbps,
                "description": p.description,
                "guestVlan": p.guest_vlan,
            }
            for p in db.query(m.BandwidthPolicy).all()
        ],
        "alerts": [
            {
                "id": a.id,
                "severity": a.severity,
                "title": a.title,
                "detail": a.detail,
                "createdAt": a.created_at,
                "labId": a.lab_id,
                "acknowledged": a.acknowledged,
                "simulated": True,
            }
            for a in alerts_q
        ],
        "audits": audits_out,
        "provisions": provisions_out,
    }


@router.post("/devices")
async def register_device(body: DeviceIn, user: m.User = Depends(get_current_user), db: Session = Depends(get_db)):
    owner = db.get(m.User, body.owner_id)
    if not owner or owner.role != "student":
        raise HTTPException(400, "Choose a student identity.")
    if user.role == "student" and user.id != owner.id:
        raise HTTPException(403, "Students can register only their own devices.")
    if user.role == "lab_incharge" and body.lab_id not in lab_ids_of(user):
        raise HTTPException(403, "That laboratory is outside your assignment.")
    mac = normalize_mac(body.mac)
    if not mac:
        raise HTTPException(400, "Enter a 12-digit MAC address.")
    if db.query(m.RegisteredDevice).filter(m.RegisteredDevice.mac == mac, m.RegisteredDevice.approval != "rejected").first():
        raise HTTPException(400, "That MAC is already in the registry.")
    lab = db.get(m.Laboratory, body.lab_id)
    if not lab:
        raise HTTPException(400, "Choose a laboratory.")
    device = m.RegisteredDevice(
        id=f"dev-{uuid4().hex[:10]}",
        owner_id=owner.id,
        student_name=owner.name,
        student_id=owner.student_id or "UNSET",
        email=owner.email,
        device_name=body.device_name.strip(),
        device_type=body.device_type,
        mac=mac,
        lab_id=lab.id,
        approval="pending",
        connection="offline",
    )
    db.add(device)
    db.add(m.NetworkAlert(id=str(uuid4()), severity="info", title="Device waiting for approval", detail=f"{owner.name} registered {device.device_name}.", lab_id=lab.id, simulated=True))
    audit(db, user.name, "Submitted a device registration", f"{device.device_name} · {device.mac}")
    db.commit()
    await hub.broadcast("device_registered", {"id": device.id})
    return {"ok": True, "id": device.id}


@router.post("/devices/{device_id}/approve")
async def approve_device(device_id: str, body: ApproveIn, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    device = db.get(m.RegisteredDevice, device_id)
    if not device:
        raise HTTPException(404, "Device not found.")
    can_manage_lab(user, device.lab_id)
    policy = db.get(m.BandwidthPolicy, body.policy_id)
    if not policy:
        raise HTTPException(400, "Choose a bandwidth policy.")
    owner = db.get(m.User, device.owner_id)
    auth = await provider.authenticate_device(device.mac, bool(owner and owner.active), True)
    provision(db, auth)
    if not auth.get("ok"):
        raise HTTPException(400, auth.get("message", "Auth failed"))
    approved = await provider.approve_access(device.mac)
    provision(db, approved)
    expires = datetime.now(timezone.utc) + timedelta(hours=body.hours)
    device.approval = "approved"
    device.policy_id = policy.id
    device.reject_reason = None
    if body.activate:
        started = await provider.activate_session(device.mac, policy.name)
        provision(db, started)
        if not started.get("ok"):
            raise HTTPException(400, started.get("message", "Activation failed"))
        device.connection = "online"
        device.access_expires_at = expires
        device.ip = device.ip or f"10.210.1.{80 + (hash(device.id) % 50)}"
        db.add(
            m.NetworkSession(
                id=f"ses-{uuid4().hex[:10]}",
                device_id=device.id,
                lab_id=device.lab_id,
                user_id=device.owner_id,
                policy_id=policy.id,
                expires_at=expires,
                status="active",
                upload_mbps=policy.upload_mbps * 0.35,
                download_mbps=policy.download_mbps * 0.5,
                provisioning="simulated",
            )
        )
    db.add(m.DeviceApproval(id=str(uuid4()), device_id=device.id, actor_id=user.id, action="approve", detail=approved.get("message", "")))
    audit(db, user.name, "Approved a device", device.mac)
    db.commit()
    await hub.broadcast("device_approved", {"id": device.id})
    return {"ok": True, "message": approved.get("message"), "physicalChange": False}


@router.post("/devices/{device_id}/reject")
async def reject_device(device_id: str, body: RejectIn, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    device = db.get(m.RegisteredDevice, device_id)
    if not device:
        raise HTTPException(404, "Device not found.")
    can_manage_lab(user, device.lab_id)
    device.approval = "rejected"
    device.connection = "offline"
    device.reject_reason = body.reason
    for session in db.query(m.NetworkSession).filter(m.NetworkSession.device_id == device.id, m.NetworkSession.status == "active"):
        session.status = "revoked"
    audit(db, user.name, "Rejected a device registration", f"{device.mac} · {body.reason}")
    db.commit()
    await hub.broadcast("device_rejected", {"id": device.id})
    return {"ok": True}


@router.post("/devices/{device_id}/revoke")
async def revoke_device(device_id: str, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    device = db.get(m.RegisteredDevice, device_id)
    if not device:
        raise HTTPException(404, "Device not found.")
    can_manage_lab(user, device.lab_id)
    ended = await provider.terminate_session(device.mac)
    provision(db, ended)
    device.approval = "revoked"
    device.connection = "offline"
    for session in db.query(m.NetworkSession).filter(m.NetworkSession.device_id == device.id, m.NetworkSession.status == "active"):
        session.status = "revoked"
    audit(db, user.name, "Revoked device access", device.mac)
    db.commit()
    await hub.broadcast("device_revoked", {"id": device.id})
    return {"ok": True, "message": ended.get("message"), "physicalChange": False}


@router.post("/sessions/{session_id}/revoke")
async def revoke_session(session_id: str, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    session = db.get(m.NetworkSession, session_id)
    if not session:
        raise HTTPException(404, "Session not found.")
    can_manage_lab(user, session.lab_id)
    device = db.get(m.RegisteredDevice, session.device_id)
    if device:
        ended = await provider.terminate_session(device.mac)
        provision(db, ended)
        device.connection = "offline"
    session.status = "revoked"
    audit(db, user.name, "Revoked a simulated session", session_id)
    db.commit()
    await hub.broadcast("session_revoked", {"id": session_id})
    return {"ok": True}


@router.post("/events")
async def create_event(body: EventIn, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    can_manage_lab(user, body.lab_id)
    if body.end <= body.start:
        raise HTTPException(400, "End must be after start.")
    event = m.UniEvent(
        id=f"evt-{uuid4().hex[:10]}",
        name=body.name.strip(),
        description=body.description.strip(),
        lab_id=body.lab_id,
        start=body.start,
        end=body.end,
        max_participants=body.max_participants,
        max_devices_per_participant=body.max_devices_per_participant,
        access_hours=body.access_hours,
        policy_id=body.policy_id,
        status=body.status,
    )
    db.add(event)
    audit(db, user.name, "Created an event", event.name)
    db.commit()
    await hub.broadcast("event_created", {"id": event.id})
    return {"ok": True, "id": event.id}


@router.put("/events/{event_id}")
async def update_event(event_id: str, body: EventIn, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    event = db.get(m.UniEvent, event_id)
    if not event:
        raise HTTPException(404, "Event not found.")
    can_manage_lab(user, body.lab_id)
    for field, value in body.model_dump().items():
        setattr(event, "max_participants" if field == "max_participants" else field if field != "max_devices_per_participant" else "max_devices_per_participant", value)
    event.name = body.name.strip()
    event.description = body.description.strip()
    event.lab_id = body.lab_id
    event.start = body.start
    event.end = body.end
    event.max_participants = body.max_participants
    event.max_devices_per_participant = body.max_devices_per_participant
    event.access_hours = body.access_hours
    event.policy_id = body.policy_id
    event.status = body.status
    audit(db, user.name, "Updated an event", event.name)
    db.commit()
    await hub.broadcast("event_updated", {"id": event.id})
    return {"ok": True}


@router.post("/events/{event_id}/participants")
async def register_participant(
    event_id: str,
    body: ParticipantIn,
    user: m.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    event = db.get(m.UniEvent, event_id)
    if not event:
        raise HTTPException(404, "Event not found.")
    if event.status == "ended":
        raise HTTPException(400, "This event has ended.")
    if user.role == "lab_incharge" and event.lab_id not in lab_ids_of(user):
        raise HTTPException(403, "That laboratory is outside your assignment.")
    mac = normalize_mac(body.device_mac) if body.device_mac else None
    if body.device_mac and not mac:
        raise HTTPException(400, "MAC address is not valid.")
    count = db.query(m.EventParticipant).filter(m.EventParticipant.event_id == event_id).count()
    if count >= event.max_participants:
        raise HTTPException(400, "This event is full.")
    # Students may only register themselves; staff may register a named participant.
    if user.role == "student":
        name, email, student_id, user_id = user.name, user.email, (user.student_id or "").upper(), user.id
    else:
        name, email, student_id, user_id = body.name.strip(), body.email.lower(), body.student_id.strip().upper(), None
    part = m.EventParticipant(
        id=str(uuid4()),
        event_id=event_id,
        name=name,
        email=email,
        student_id=student_id,
        device_mac=mac,
        status="registered",
        user_id=user_id,
    )
    db.add(part)
    audit(db, user.name, "Registered event participant", event_id)
    db.commit()
    await hub.broadcast("participant_registered", {"id": part.id, "eventId": event_id})
    return {"ok": True, "id": part.id}


@router.post("/participants/{participant_id}/review")
async def review_participant(
    participant_id: str,
    approve: bool = True,
    user: m.User = Depends(require_roles("super_admin", "lab_incharge")),
    db: Session = Depends(get_db),
):
    part = db.get(m.EventParticipant, participant_id)
    if not part:
        raise HTTPException(404, "Participant not found.")
    event = db.get(m.UniEvent, part.event_id)
    if not event:
        raise HTTPException(404, "Event not found.")
    can_manage_lab(user, event.lab_id)
    part.status = "approved" if approve else "rejected"
    audit(db, user.name, "Approved event participant" if approve else "Rejected event participant", part.email)
    db.commit()
    await hub.broadcast("participant_reviewed", {"id": participant_id, "status": part.status})
    return {"ok": True, "status": part.status}


@router.post("/alerts/{alert_id}/ack")
async def ack_alert(alert_id: str, user: m.User = Depends(require_roles("super_admin", "lab_incharge")), db: Session = Depends(get_db)):
    alert = db.get(m.NetworkAlert, alert_id)
    if not alert:
        raise HTTPException(404, "Alert not found.")
    if user.role == "lab_incharge":
        if not alert.lab_id or alert.lab_id not in lab_ids_of(user):
            raise HTTPException(403, "That alert is outside your assigned laboratories.")
    alert.acknowledged = True
    db.commit()
    await hub.broadcast("alert_acked", {"id": alert_id})
    return {"ok": True}


@router.post("/labs/{lab_id}")
def update_lab(lab_id: str, body: LabPatch, user: m.User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    lab = db.get(m.Laboratory, lab_id)
    if not lab:
        raise HTTPException(404, "Lab not found.")
    lab.capacity = body.capacity
    lab.vlan_id = body.vlan_id
    lab.note = body.note
    lab.default_policy_id = body.default_policy_id
    audit(db, user.name, "Updated a laboratory", lab_id)
    db.commit()
    return {"ok": True}


@router.post("/policies")
def save_policy(body: PolicyIn, user: m.User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    policy_id = body.id or f"pol-{uuid4().hex[:8]}"
    existing = db.get(m.BandwidthPolicy, policy_id) if body.id else None
    if existing:
        existing.name = body.name
        existing.download_mbps = body.download_mbps
        existing.upload_mbps = body.upload_mbps
        existing.description = body.description
        existing.guest_vlan = body.guest_vlan
    else:
        db.add(m.BandwidthPolicy(id=policy_id, name=body.name, download_mbps=body.download_mbps, upload_mbps=body.upload_mbps, description=body.description, guest_vlan=body.guest_vlan))
    audit(db, user.name, "Saved a bandwidth policy", body.name)
    db.commit()
    return {"ok": True, "id": policy_id}


@router.post("/users/staff")
def create_staff(body: StaffIn, user: m.User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    if db.query(m.User).filter(m.User.email == body.email.lower()).first():
        raise HTTPException(400, "That email is already in use.")
    if body.role == "lab_incharge" and not body.lab_ids:
        raise HTTPException(400, "Assign at least one laboratory.")
    staff = m.User(
        id=f"user-{uuid4().hex[:8]}",
        name=body.name.strip(),
        email=body.email.lower(),
        role=body.role,
        password_hash=hash_password(body.password),
        active=True,
        lab_ids=",".join(body.lab_ids) if body.role == "lab_incharge" else "lab-innovation,lab-networks,lab-robotics",
    )
    db.add(staff)
    audit(db, user.name, "Added a staff account", staff.email)
    db.commit()
    return {"ok": True, "id": staff.id}


@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket, token: str | None = None):
    # Require a bearer token query param so anonymous sockets cannot join the hub.
    if not token:
        await ws.close(code=4401)
        return
    payload = decode_token(token)
    if not payload or "sub" not in payload:
        await ws.close(code=4401)
        return
    db = SessionLocal()
    try:
        user = db.get(m.User, payload["sub"])
        if not user or not user.active:
            await ws.close(code=4401)
            return
    finally:
        db.close()
    await hub.connect(ws)
    try:
        await ws.send_text('{"event":"connected","payload":{"demo":true}}')
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        await hub.disconnect(ws)


@router.post("/admin/reseed")
def reseed(user: m.User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    from app.core.database import Base, engine
    from app.services.seed import seed_database

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    seed_database(db)
    audit(db, user.name, "Reseeded demo campus", "database")
    db.commit()
    return {"ok": True}
