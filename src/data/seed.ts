import { digestPassword } from "@/lib/format";
import type {
  AuditEntry,
  BandwidthPolicy,
  InfraDevice,
  Laboratory,
  NetAlert,
  NetworkSession,
  Participant,
  ProvisionRecord,
  RegisteredDevice,
  Role,
  TrafficPoint,
  UniEvent,
  User,
} from "@/types";

export const DEMO_STAFF_DESKS: { userId: string; name: string; role: Role }[] = [
  { userId: "user-admin", name: "CampusGrid Admin", role: "super_admin" },
  { userId: "user-lab", name: "Lab Incharge", role: "lab_incharge" },
];

export const SEED_STAFF: { email: string; role: Role; name: string }[] = [
  { email: "admin@campusgrid.local", role: "super_admin", name: "CampusGrid Admin" },
  { email: "lab@campusgrid.local", role: "lab_incharge", name: "Lab Incharge" },
];

const DEMO_STUDENT_PASSWORD = "StudentDemo!123";

function mac(kind: number, index: number): string {
  const bytes = [0x02, kind & 255, 0xb1, (index >> 16) & 255, (index >> 8) & 255, index & 255];
  return bytes.map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(":");
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

function daysFromNow(days: number, extraHours = 0): string {
  return new Date(Date.now() + (days * 24 + extraHours) * 3_600_000).toISOString();
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 3_600_000).toISOString();
}

export interface DemoCampusSnapshot {
  users: User[];
  labs: Laboratory[];
  policies: BandwidthPolicy[];
  infra: InfraDevice[];
  devices: RegisteredDevice[];
  sessions: NetworkSession[];
  events: UniEvent[];
  participants: Participant[];
  alerts: NetAlert[];
  audits: AuditEntry[];
  provisions: ProvisionRecord[];
  traffic: TrafficPoint[];
}

export function buildDemoCampus(): DemoCampusSnapshot {
  const nowIso = new Date().toISOString();
  const studentDigest = digestPassword(DEMO_STUDENT_PASSWORD);

  const policies: BandwidthPolicy[] = [
    { id: "pol-hack", name: "Hackathon fair", downloadMbps: 20, uploadMbps: 8, description: "Shared event profile.", guestVlan: false },
    { id: "pol-lab", name: "Lab standard", downloadMbps: 10, uploadMbps: 4, description: "Default teaching-lab profile.", guestVlan: false },
    { id: "pol-guest", name: "Guest restricted", downloadMbps: 2, uploadMbps: 1, description: "Guest VLAN profile.", guestVlan: true },
    { id: "pol-burst", name: "Workshop burst", downloadMbps: 30, uploadMbps: 10, description: "Short workshop profile.", guestVlan: false },
  ];

  const labs: Laboratory[] = [
    {
      id: "lab-innovation",
      name: "Innovation Lab",
      code: "INN-01",
      building: "Engineering Block A",
      floor: "2",
      capacity: 40,
      vlanId: 210,
      position: [-9, 0, -2],
      defaultPolicyId: "pol-hack",
      note: "Primary event hall.",
    },
    {
      id: "lab-networks",
      name: "Networks Laboratory",
      code: "NET-02",
      building: "Engineering Block B",
      floor: "1",
      capacity: 32,
      vlanId: 220,
      position: [8, 0, -3],
      defaultPolicyId: "pol-lab",
      note: "Teaching lab.",
    },
    {
      id: "lab-robotics",
      name: "Robotics Workshop",
      code: "ROB-03",
      building: "Research Annex",
      floor: "1",
      capacity: 24,
      vlanId: 230,
      position: [0.5, 0, 8],
      defaultPolicyId: "pol-burst",
      note: "Workshop bay.",
    },
  ];

  const infra: InfraDevice[] = [
    { id: "gw-1", name: "Campus gateway", kind: "gateway", status: "online", ip: "10.10.0.1", mac: mac(1, 1), latencyMs: 4, packetLossPct: 0, uptimePct: 99.95, telemetry: "simulated" },
    { id: "fw-1", name: "Perimeter firewall", kind: "firewall", status: "online", ip: "10.10.0.2", mac: mac(1, 2), latencyMs: 3, packetLossPct: 0, uptimePct: 99.9, telemetry: "simulated" },
    { id: "cr-1", name: "Core router", kind: "core_router", status: "online", ip: "10.10.1.1", mac: mac(1, 3), latencyMs: 2, packetLossPct: 0, uptimePct: 99.98, telemetry: "simulated" },
    { id: "sw-inn", name: "Innovation switch", kind: "switch", labId: "lab-innovation", status: "online", ip: "10.10.21.1", mac: mac(2, 1), latencyMs: 2, packetLossPct: 0.1, uptimePct: 99.2, telemetry: "simulated" },
    { id: "sw-net", name: "Networks switch", kind: "switch", labId: "lab-networks", status: "online", ip: "10.10.22.1", mac: mac(2, 2), latencyMs: 3, packetLossPct: 0, uptimePct: 99.4, telemetry: "simulated" },
    { id: "sw-rob", name: "Robotics switch", kind: "switch", labId: "lab-robotics", status: "online", ip: "10.10.23.1", mac: mac(2, 3), latencyMs: 6, packetLossPct: 0.4, uptimePct: 97.1, telemetry: "simulated" },
    { id: "ap-inn-1", name: "INN-AP-01", kind: "access_point", labId: "lab-innovation", status: "online", ip: "10.10.21.11", mac: mac(3, 1), latencyMs: 8, packetLossPct: 0.2, uptimePct: 99.1, telemetry: "simulated" },
    { id: "ap-inn-2", name: "INN-AP-02", kind: "access_point", labId: "lab-innovation", status: "online", ip: "10.10.21.12", mac: mac(3, 2), latencyMs: 9, packetLossPct: 0.3, uptimePct: 98.6, telemetry: "simulated" },
    { id: "ap-net-1", name: "NET-AP-01", kind: "access_point", labId: "lab-networks", status: "online", ip: "10.10.22.11", mac: mac(3, 3), latencyMs: 7, packetLossPct: 0.1, uptimePct: 99.4, telemetry: "simulated" },
    { id: "ap-net-2", name: "NET-AP-02", kind: "access_point", labId: "lab-networks", status: "online", ip: "10.10.22.12", mac: mac(3, 4), latencyMs: 11, packetLossPct: 0.5, uptimePct: 98.2, telemetry: "simulated" },
    { id: "ap-rob-1", name: "ROB-AP-01", kind: "access_point", labId: "lab-robotics", status: "offline", ip: "10.10.23.11", mac: mac(3, 5), latencyMs: 0, packetLossPct: 100, uptimePct: 0, telemetry: "simulated" },
  ];

  const users: User[] = [
    {
      id: "user-admin",
      name: "CampusGrid Admin",
      email: "admin@campusgrid.local",
      role: "super_admin",
      labIds: ["lab-innovation", "lab-networks", "lab-robotics"],
      active: true,
      createdAt: daysAgo(1),
      seedProfile: true,
    },
    {
      id: "user-lab",
      name: "Lab Incharge",
      email: "lab@campusgrid.local",
      role: "lab_incharge",
      labIds: ["lab-innovation", "lab-networks"],
      active: true,
      createdAt: daysAgo(1),
      seedProfile: true,
    },
    {
      id: "user-student-demo",
      name: "Jordan Lee",
      email: "student@campusgrid.demo",
      role: "student",
      studentId: "NB2026042",
      labIds: [],
      active: true,
      createdAt: daysAgo(14),
      passDigest: studentDigest,
      seedProfile: true,
    },
    {
      id: "student-2",
      name: "Sara Khan",
      email: "sara.khan@campusgrid.local",
      role: "student",
      studentId: "NB2026001",
      labIds: [],
      active: true,
      createdAt: daysAgo(18),
      passDigest: studentDigest,
      seedProfile: true,
    },
    {
      id: "student-3",
      name: "Maya Chen",
      email: "maya.chen@campusgrid.local",
      role: "student",
      studentId: "NB2026003",
      labIds: [],
      active: true,
      createdAt: daysAgo(17),
      passDigest: studentDigest,
      seedProfile: true,
    },
  ];

  const devices: RegisteredDevice[] = [
    {
      id: "dev-pending-1",
      ownerId: "user-student-demo",
      studentName: "Jordan Lee",
      studentId: "NB2026042",
      email: "student@campusgrid.demo",
      deviceName: "Jordan's laptop",
      deviceType: "laptop",
      mac: mac(4, 42),
      labId: "lab-innovation",
      registeredAt: hoursAgo(5),
      approval: "pending",
      connection: "offline",
    },
    {
      id: "dev-1",
      ownerId: "student-2",
      studentName: "Sara Khan",
      studentId: "NB2026001",
      email: "sara.khan@campusgrid.local",
      deviceName: "Sara's laptop",
      deviceType: "laptop",
      mac: mac(4, 1),
      ip: "10.10.21.84",
      labId: "lab-innovation",
      registeredAt: daysAgo(8),
      approval: "approved",
      connection: "online",
      policyId: "pol-hack",
      accessExpiresAt: hoursFromNow(6),
    },
    {
      id: "dev-3",
      ownerId: "student-3",
      studentName: "Maya Chen",
      studentId: "NB2026003",
      email: "maya.chen@campusgrid.local",
      deviceName: "Maya's phone",
      deviceType: "phone",
      mac: mac(4, 3),
      ip: "10.10.22.88",
      labId: "lab-networks",
      registeredAt: daysAgo(6),
      approval: "approved",
      connection: "online",
      policyId: "pol-lab",
      accessExpiresAt: hoursFromNow(4),
    },
    {
      id: "dev-reject",
      ownerId: "student-3",
      studentName: "Maya Chen",
      studentId: "NB2026003",
      email: "maya.chen@campusgrid.local",
      deviceName: "Maya's tablet",
      deviceType: "tablet",
      mac: mac(4, 33),
      labId: "lab-networks",
      registeredAt: daysAgo(3),
      approval: "rejected",
      connection: "offline",
      rejectReason: "Incomplete roster match",
    },
  ];

  const sessions: NetworkSession[] = [
    {
      id: "ses-1",
      deviceId: "dev-1",
      labId: "lab-innovation",
      eventId: "evt-hack",
      userId: "student-2",
      policyId: "pol-hack",
      startedAt: hoursAgo(2),
      expiresAt: hoursFromNow(6),
      status: "active",
      uploadMbps: 2.4,
      downloadMbps: 8.5,
      provisioning: "simulated",
    },
    {
      id: "ses-3",
      deviceId: "dev-3",
      labId: "lab-networks",
      userId: "student-3",
      policyId: "pol-lab",
      startedAt: hoursAgo(1),
      expiresAt: hoursFromNow(4),
      status: "active",
      uploadMbps: 1.2,
      downloadMbps: 4.1,
      provisioning: "simulated",
    },
  ];

  const events: UniEvent[] = [
    {
      id: "evt-hack",
      name: "CyberNexus Hackathon",
      description: "Weekend build sprint with temporary lab internet and guest VLAN routing.",
      labId: "lab-innovation",
      start: hoursAgo(2),
      end: hoursFromNow(22),
      maxParticipants: 60,
      maxDevicesPerParticipant: 2,
      accessHours: 12,
      policyId: "pol-hack",
      status: "live",
    },
    {
      id: "evt-wifi",
      name: "Wireless Workshop",
      description: "Hands-on AP and captive portal lab.",
      labId: "lab-networks",
      start: daysFromNow(2),
      end: daysFromNow(2, 6),
      maxParticipants: 32,
      maxDevicesPerParticipant: 1,
      accessHours: 6,
      policyId: "pol-lab",
      status: "scheduled",
    },
    {
      id: "evt-robot",
      name: "Robotics Open Night",
      description: "Guest VLAN demo for visitors.",
      labId: "lab-robotics",
      start: daysAgo(5),
      end: daysAgo(4),
      maxParticipants: 24,
      maxDevicesPerParticipant: 1,
      accessHours: 4,
      policyId: "pol-guest",
      status: "ended",
    },
  ];

  const participants: Participant[] = [
    {
      id: "part-1",
      eventId: "evt-hack",
      name: "Sara Khan",
      email: "sara.khan@campusgrid.local",
      studentId: "NB2026001",
      deviceMac: mac(4, 1),
      status: "approved",
      userId: "student-2",
      sessionId: "ses-1",
    },
    {
      id: "part-2",
      eventId: "evt-hack",
      name: "Owen Brooks",
      email: "owen.brooks@campusgrid.local",
      studentId: "NB2026014",
      deviceMac: mac(4, 14),
      status: "approved",
    },
    {
      id: "part-3",
      eventId: "evt-wifi",
      name: "Maya Chen",
      email: "maya.chen@campusgrid.local",
      studentId: "NB2026003",
      status: "registered",
      userId: "student-3",
    },
  ];

  const alerts: NetAlert[] = [
    {
      id: "alert-ready",
      severity: "info",
      title: "CampusGrid ready",
      detail: "Use staff desks on the landing page or sign in with the sample student account.",
      createdAt: nowIso,
      acknowledged: false,
      simulated: true,
    },
    {
      id: "alert-rob-ap",
      severity: "warning",
      title: "Robotics AP offline",
      detail: "ROB-AP-01 reports offline. Bring it online from Laboratories when ready.",
      labId: "lab-robotics",
      createdAt: hoursAgo(6),
      acknowledged: false,
      simulated: true,
    },
  ];

  const audits: AuditEntry[] = [
    { id: "audit-seed", actor: "System", action: "Seeded campus", target: "CampusGrid University", at: nowIso },
  ];

  const provisions: ProvisionRecord[] = [
    {
      id: "prov-1",
      at: hoursAgo(2),
      operation: "approve",
      provider: "mock",
      detail: "Mock approval recorded for Sara's laptop.",
      deviceMac: mac(4, 1),
      physicalChange: false,
    },
    {
      id: "prov-2",
      at: hoursAgo(1),
      operation: "activate",
      provider: "mock",
      detail: "Simulated session started with Hackathon fair (20/8 Mbps).",
      deviceMac: mac(4, 1),
      physicalChange: false,
    },
  ];

  const traffic: TrafficPoint[] = [];
  const baseT = Date.now() - 60 * 4_000;
  for (let i = 0; i < 48; i += 1) {
    const wave = Math.sin(i / 6) * 12 + 28;
    const clients = 18 + Math.round(Math.sin(i / 4) * 4);
    traffic.push({
      t: baseT + i * 4_000,
      down: wave + (i % 5),
      up: wave * 0.35 + (i % 3),
      clients,
      source: "simulated",
    });
  }

  return {
    users,
    labs,
    policies,
    infra,
    devices,
    sessions,
    events,
    participants,
    alerts,
    audits,
    provisions,
    traffic,
  };
}

export const DEMO_SAMPLE_STUDENT = {
  email: "student@campusgrid.demo",
  password: DEMO_STUDENT_PASSWORD,
};