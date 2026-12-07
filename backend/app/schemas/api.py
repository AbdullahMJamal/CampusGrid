from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


Role = Literal["super_admin", "lab_incharge", "student"]


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: Role
    student_id: str | None = None
    lab_ids: list[str] = []
    active: bool
    created_at: datetime


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class RegisterStudentIn(BaseModel):
    name: str = Field(min_length=3)
    email: EmailStr
    student_id: str = Field(min_length=4)
    password: str = Field(min_length=8)


class DeviceIn(BaseModel):
    owner_id: str
    device_name: str
    device_type: Literal["laptop", "phone", "tablet"]
    mac: str
    lab_id: str


class ApproveIn(BaseModel):
    hours: int = Field(ge=1, le=72, default=4)
    policy_id: str
    activate: bool = True


class RejectIn(BaseModel):
    reason: str = Field(min_length=3)


class EventIn(BaseModel):
    name: str = Field(min_length=3)
    description: str = ""
    lab_id: str
    start: datetime
    end: datetime
    max_participants: int = Field(ge=1, default=40)
    max_devices_per_participant: int = Field(ge=1, default=2)
    access_hours: int = Field(ge=1, default=8)
    policy_id: str
    status: Literal["draft", "scheduled", "live", "ended"] = "scheduled"


class ParticipantIn(BaseModel):
    name: str
    email: EmailStr
    student_id: str
    device_mac: str | None = None


class PolicyIn(BaseModel):
    id: str | None = None
    name: str
    download_mbps: float = Field(ge=1)
    upload_mbps: float = Field(ge=1)
    description: str = ""
    guest_vlan: bool = False


class LabPatch(BaseModel):
    capacity: int = Field(ge=1)
    vlan_id: int = Field(ge=1, le=4094)
    note: str = ""
    default_policy_id: str


class StaffIn(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)
    role: Literal["super_admin", "lab_incharge"]
    lab_ids: list[str] = []


class DashboardOut(BaseModel):
    students: int
    connected_devices: int
    active_labs: int
    online_access_points: int
    uptime_pct: float
    downlink_mbps: float
    uplink_used_mbps: float
    utilization_pct: float
    pending_approvals: int
    active_events: int
    open_alerts: int
    source: Literal["simulated"] = "simulated"
    institution: str
    uplink_mbps: float
