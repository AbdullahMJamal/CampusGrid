export type Role = "super_admin" | "lab_incharge" | "student";

export type LabStatus = "online" | "degraded" | "offline";
export type Approval = "pending" | "approved" | "rejected" | "revoked";
export type Connection = "online" | "offline";
export type DeviceType = "laptop" | "phone" | "tablet";
export type InfraKind = "gateway" | "firewall" | "core_router" | "switch" | "access_point";
export type EventStatus = "draft" | "scheduled" | "live" | "ended";
export type ParticipantStatus = "registered" | "approved" | "rejected";
export type SessionStatus = "active" | "expired" | "revoked";
export type AlertSeverity = "info" | "warning" | "critical";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentId?: string;
  labIds: string[];
  active: boolean;
  createdAt: string;
  /** Local demo digest for accounts created in this browser — never a shipped secret. */
  passDigest?: string;
  /** Seeded campus staff/students for exploration (one-click enter). */
  seedProfile?: boolean;
}

export interface Laboratory {
  id: string;
  name: string;
  code: string;
  building: string;
  floor: string;
  capacity: number;
  vlanId: number;
  position: [number, number, number];
  defaultPolicyId: string;
  note: string;
}

export interface InfraDevice {
  id: string;
  name: string;
  kind: InfraKind;
  labId?: string;
  status: LabStatus;
  ip: string;
  mac: string;
  latencyMs: number;
  packetLossPct: number;
  uptimePct: number;
  telemetry: "simulated";
}

export interface RegisteredDevice {
  id: string;
  ownerId: string;
  studentName: string;
  studentId: string;
  email: string;
  deviceName: string;
  deviceType: DeviceType;
  mac: string;
  ip?: string;
  labId: string;
  registeredAt: string;
  approval: Approval;
  connection: Connection;
  policyId?: string;
  accessExpiresAt?: string;
  rejectReason?: string;
}

export interface NetworkSession {
  id: string;
  deviceId: string;
  labId: string;
  eventId?: string;
  userId: string;
  policyId: string;
  startedAt: string;
  expiresAt: string;
  status: SessionStatus;
  uploadMbps: number;
  downloadMbps: number;
  provisioning: "simulated";
}

export interface UniEvent {
  id: string;
  name: string;
  description: string;
  labId: string;
  start: string;
  end: string;
  maxParticipants: number;
  maxDevicesPerParticipant: number;
  accessHours: number;
  policyId: string;
  status: EventStatus;
}

export interface Participant {
  id: string;
  eventId: string;
  name: string;
  email: string;
  studentId: string;
  deviceMac?: string;
  status: ParticipantStatus;
  userId?: string;
  sessionId?: string;
}

export interface BandwidthPolicy {
  id: string;
  name: string;
  downloadMbps: number;
  uploadMbps: number;
  description: string;
  guestVlan: boolean;
}

export interface NetAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  createdAt: string;
  labId?: string;
  acknowledged: boolean;
  simulated: true;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
}

export interface ProvisionRecord {
  id: string;
  at: string;
  operation: "authenticate" | "approve" | "activate" | "terminate" | "assign_policy" | "status";
  provider: "mock" | "live";
  detail: string;
  deviceMac?: string;
  physicalChange: false;
}

export interface TrafficPoint {
  t: number;
  down: number;
  up: number;
  clients: number;
  source: "simulated";
}

export interface Toast {
  id: string;
  tone: "info" | "ok" | "warn" | "err";
  text: string;
}

export interface ProviderResult {
  ok: boolean;
  provider: "mock" | "live";
  operation: ProvisionRecord["operation"];
  message: string;
  physicalChange: false;
  deviceMac?: string;
}
