from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(180), unique=True, index=True)
    role: Mapped[str] = mapped_column(String(32), index=True)
    student_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    lab_ids: Mapped[str] = mapped_column(Text, default="")  # comma-separated


class Laboratory(Base):
    __tablename__ = "laboratories"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    code: Mapped[str] = mapped_column(String(32), unique=True)
    building: Mapped[str] = mapped_column(String(120))
    floor: Mapped[str] = mapped_column(String(16))
    capacity: Mapped[int] = mapped_column(Integer, default=30)
    vlan_id: Mapped[int] = mapped_column(Integer)
    pos_x: Mapped[float] = mapped_column(Float, default=0)
    pos_y: Mapped[float] = mapped_column(Float, default=0)
    pos_z: Mapped[float] = mapped_column(Float, default=0)
    default_policy_id: Mapped[str] = mapped_column(String(64))
    note: Mapped[str] = mapped_column(Text, default="")


class NetworkDevice(Base):
    __tablename__ = "network_devices"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    kind: Mapped[str] = mapped_column(String(32), index=True)
    lab_id: Mapped[str | None] = mapped_column(String(64), ForeignKey("laboratories.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="online")
    ip: Mapped[str] = mapped_column(String(64))
    mac: Mapped[str] = mapped_column(String(32))
    latency_ms: Mapped[float] = mapped_column(Float, default=0)
    packet_loss_pct: Mapped[float] = mapped_column(Float, default=0)
    uptime_pct: Mapped[float] = mapped_column(Float, default=100)
    telemetry: Mapped[str] = mapped_column(String(32), default="simulated")


class BandwidthPolicy(Base):
    __tablename__ = "bandwidth_policies"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    download_mbps: Mapped[float] = mapped_column(Float)
    upload_mbps: Mapped[float] = mapped_column(Float)
    description: Mapped[str] = mapped_column(Text, default="")
    guest_vlan: Mapped[bool] = mapped_column(Boolean, default=False)


class RegisteredDevice(Base):
    __tablename__ = "registered_devices"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    owner_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id"), index=True)
    student_name: Mapped[str] = mapped_column(String(120))
    student_id: Mapped[str] = mapped_column(String(64))
    email: Mapped[str] = mapped_column(String(180))
    device_name: Mapped[str] = mapped_column(String(120))
    device_type: Mapped[str] = mapped_column(String(32))
    mac: Mapped[str] = mapped_column(String(32), index=True)
    ip: Mapped[str | None] = mapped_column(String(64), nullable=True)
    lab_id: Mapped[str] = mapped_column(String(64), ForeignKey("laboratories.id"), index=True)
    registered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    approval: Mapped[str] = mapped_column(String(16), default="pending", index=True)
    connection: Mapped[str] = mapped_column(String(16), default="offline")
    policy_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    access_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reject_reason: Mapped[str | None] = mapped_column(Text, nullable=True)


class DeviceApproval(Base):
    __tablename__ = "device_approvals"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    device_id: Mapped[str] = mapped_column(String(64), ForeignKey("registered_devices.id"), index=True)
    actor_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(32))
    detail: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class NetworkSession(Base):
    __tablename__ = "network_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    device_id: Mapped[str] = mapped_column(String(64), ForeignKey("registered_devices.id"), index=True)
    lab_id: Mapped[str] = mapped_column(String(64), ForeignKey("laboratories.id"), index=True)
    event_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    user_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id"), index=True)
    policy_id: Mapped[str] = mapped_column(String(64), ForeignKey("bandwidth_policies.id"))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(16), default="active", index=True)
    upload_mbps: Mapped[float] = mapped_column(Float, default=0)
    download_mbps: Mapped[float] = mapped_column(Float, default=0)
    provisioning: Mapped[str] = mapped_column(String(32), default="simulated")


class UniEvent(Base):
    __tablename__ = "events"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    lab_id: Mapped[str] = mapped_column(String(64), ForeignKey("laboratories.id"), index=True)
    start: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    max_participants: Mapped[int] = mapped_column(Integer, default=40)
    max_devices_per_participant: Mapped[int] = mapped_column(Integer, default=2)
    access_hours: Mapped[int] = mapped_column(Integer, default=8)
    policy_id: Mapped[str] = mapped_column(String(64), ForeignKey("bandwidth_policies.id"))
    status: Mapped[str] = mapped_column(String(16), default="scheduled", index=True)


class EventParticipant(Base):
    __tablename__ = "event_participants"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    event_id: Mapped[str] = mapped_column(String(64), ForeignKey("events.id"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(180))
    student_id: Mapped[str] = mapped_column(String(64))
    device_mac: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="registered")
    user_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    session_id: Mapped[str | None] = mapped_column(String(64), nullable=True)


class NetworkAlert(Base):
    __tablename__ = "network_alerts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    severity: Mapped[str] = mapped_column(String(16), default="info")
    title: Mapped[str] = mapped_column(String(200))
    detail: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    lab_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    acknowledged: Mapped[bool] = mapped_column(Boolean, default=False)
    simulated: Mapped[bool] = mapped_column(Boolean, default=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    actor: Mapped[str] = mapped_column(String(120))
    action: Mapped[str] = mapped_column(String(200))
    target: Mapped[str] = mapped_column(String(200))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ProvisionRecord(Base):
    __tablename__ = "provision_records"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    operation: Mapped[str] = mapped_column(String(32))
    provider: Mapped[str] = mapped_column(String(16))
    detail: Mapped[str] = mapped_column(Text)
    device_mac: Mapped[str | None] = mapped_column(String(32), nullable=True)
    physical_change: Mapped[bool] = mapped_column(Boolean, default=False)


class Institution(Base):
    __tablename__ = "institution"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(160), default="Northbridge University")
    uplink_mbps: Mapped[float] = mapped_column(Float, default=1000)
