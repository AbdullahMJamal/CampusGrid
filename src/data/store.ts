import { create } from "zustand";
import { buildDemoCampus } from "@/data/seed";
import {
  digestPassword,
  isEmail,
  normalizeMac,
  parseCsv,
  STAFF_DESK_UNLOCK,
  uid,
} from "@/lib/format";
import { liveNetworkProvider, mockNetworkProvider } from "@/lib/provider";
import type {
  BandwidthPolicy,
  DeviceType,
  InfraDevice,
  Laboratory,
  NetAlert,
  Participant,
  ProvisionRecord,
  ProviderResult,
  RegisteredDevice,
  Role,
  Toast,
  TrafficPoint,
  UniEvent,
  User,
} from "@/types";

function provisionFrom(result: ProviderResult): ProvisionRecord {
  return {
    id: uid("prov"),
    at: new Date().toISOString(),
    operation: result.operation,
    provider: result.provider,
    detail: result.message,
    deviceMac: result.deviceMac,
    physicalChange: false,
  };
}

const SESSION_KEY = "campusgrid-session";

function readPersistedSession(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writePersistedSession(userId: string | null): void {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function campusDefaults() {
  const snap = buildDemoCampus();
  const storedSession = readPersistedSession();
  const sessionUserId =
    storedSession && snap.users.some((u) => u.id === storedSession) ? storedSession : null;
  return {
    ...snap,
    institution: "CampusGrid University",
    uplinkMbps: 1000,
    sessionUserId,
    accessToken: null as string | null,
    focusLabId: "lab-innovation" as string | null,
    paused: false,
    simSpeed: 1 as 1 | 2 | 4,
    toasts: [] as Toast[],
    guideEnabled: true,
    guideActive: false,
    guideStep: 0,
  };
}

function currentUser(state: LabLinkState): User | null {
  return state.users.find((u) => u.id === state.sessionUserId) ?? null;
}

function staffCanTouchLab(me: User | null, labId: string): boolean {
  if (!me || me.role === "student") return false;
  if (me.role === "super_admin") return true;
  return me.labIds.includes(labId);
}

function pushToast(state: LabLinkState, text: string, tone: Toast["tone"] = "info"): Toast[] {
  const toast: Toast = { id: uid("toast"), tone, text };
  return [...state.toasts, toast].slice(-6);
}

function audit(state: LabLinkState, action: string, target: string, actor?: string) {
  const me = currentUser(state);
  return [
  {
      id: uid("audit"),
      actor: actor ?? me?.name ?? "System",
      action,
      target,
      at: new Date().toISOString(),
    },
    ...state.audits,
  ].slice(0, 200);
}

export interface LabLinkState {
  users: User[];
  labs: Laboratory[];
  policies: BandwidthPolicy[];
  infra: InfraDevice[];
  devices: RegisteredDevice[];
  sessions: import("@/types").NetworkSession[];
  events: UniEvent[];
  participants: Participant[];
  alerts: NetAlert[];
  audits: import("@/types").AuditEntry[];
  provisions: import("@/types").ProvisionRecord[];
  traffic: TrafficPoint[];
  institution: string;
  uplinkMbps: number;
  sessionUserId: string | null;
  accessToken: string | null;
  focusLabId: string | null;
  paused: boolean;
  simSpeed: 1 | 2 | 4;
  toasts: Toast[];
  guideEnabled: boolean;
  guideActive: boolean;
  guideStep: number;

  login: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  loginAsDemo: (userId: string, unlock: string) => string | null;
  registerStudent: (input: { name: string; email: string; studentId: string; password: string }) => Promise<string | null>;
  registerDevice: (form: { ownerId: string; deviceName: string; deviceType: DeviceType; mac: string; labId: string }) => string | null;
  approveDevice: (deviceId: string, hours: number, policyId: string, activate: boolean) => Promise<string | null>;
  rejectDevice: (deviceId: string, reason: string) => string | null;
  revokeAccess: (deviceId: string) => Promise<string | null>;
  revokeSession: (sessionId: string) => Promise<string | null>;
  createEvent: (payload: Omit<UniEvent, "id">) => string | null;
  updateEvent: (id: string, payload: Partial<Omit<UniEvent, "id">>) => string | null;
  registerParticipant: (
    eventId: string,
    input: { name: string; email: string; studentId: string; deviceMac?: string },
  ) => string | null;
  reviewParticipant: (participantId: string, approve: boolean) => Promise<string | null>;
  importParticipants: (
    eventId: string,
    csv: string,
  ) => { added: number; errors: string[] } | { error: string };
  createStaff: (form: { name: string; email: string; password: string; role: Role; labIds: string[] }) => string | null;
  setUserActive: (userId: string, active: boolean) => void;
  updateLab: (id: string, patch: Partial<Pick<Laboratory, "capacity" | "vlanId" | "defaultPolicyId" | "note">>) => string | null;
  savePolicy: (policy: BandwidthPolicy) => string | null;
  applyPolicyToLab: (labId: string, policyId: string) => Promise<string | null>;
  ackAlert: (alertId: string) => void;
  setPaused: (paused: boolean) => void;
  setSimSpeed: (speed: 1 | 2 | 4) => void;
  injectSimLoad: () => string | null;
  simulateDisconnect: () => string | null;
  flipLabAccessPoint: (labId: string) => string | null;
  setInfraStatus: (infraId: string, status: InfraDevice["status"]) => string | null;
  setFocusLab: (labId: string | null) => void;
  setInstitution: (name: string) => void;
  setUplink: (mbps: number) => void;
  reseed: () => void;
  testLiveProvider: () => Promise<string>;
  startGuide: () => void;
  stopGuide: () => void;
  nextGuideStep: () => void;
  prevGuideStep: () => void;
  completeGuide: () => void;
  setGuideEnabled: (enabled: boolean) => void;
  dismissToast: (id: string) => void;
  refreshCampus: () => Promise<void>;
  tick: () => void;
}

export const useLabLink = create<LabLinkState>((set, get) => ({
  ...campusDefaults(),

  login: async (email, password) => {
    const trimmed = email.trim().toLowerCase();
    const user = get().users.find((u) => u.email === trimmed && u.active);
    if (!user) return "No active account matches that email.";
    if (!user.passDigest) return "This account uses a staff desk unlock on the landing page.";
    if (user.passDigest !== digestPassword(password)) return "Incorrect password.";
    set({ sessionUserId: user.id, accessToken: null });
    writePersistedSession(user.id);
    if (get().guideEnabled) set({ guideActive: true, guideStep: 0 });
    return null;
  },

  logout: () => {
    set({ sessionUserId: null, accessToken: null, guideActive: false, guideStep: 0 });
    writePersistedSession(null);
  },

  loginAsDemo: (userId, unlock) => {
    if (unlock.trim() !== STAFF_DESK_UNLOCK) return `Type exactly: ${STAFF_DESK_UNLOCK}`;
    const user = get().users.find((u) => u.id === userId && u.active);
    if (!user) return "Demo desk not found.";
    if (user.role === "student") return "Student desks use email sign-in.";
    set({ sessionUserId: user.id, accessToken: null });
    writePersistedSession(user.id);
    if (get().guideEnabled) set({ guideActive: true, guideStep: 0 });
    return null;
  },

  registerStudent: async ({ name, email, studentId, password }) => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedStudentId = studentId.trim();
    if (!trimmedName) return "Enter your full name.";
    if (!isEmail(trimmedEmail)) return "Enter a valid email.";
    if (trimmedStudentId.length < 3) return "Enter a student ID.";
    if (password.length < 6) return "Password must be at least 6 characters.";
    if (get().users.some((u) => u.email === trimmedEmail)) return "An account with that email already exists.";
    const user: User = {
      id: uid("user"),
      name: trimmedName,
      email: trimmedEmail,
      role: "student",
      studentId: trimmedStudentId,
      labIds: [],
      active: true,
      createdAt: new Date().toISOString(),
      passDigest: digestPassword(password),
    };
    set((state) => ({
      users: [user, ...state.users],
      audits: audit(state, "Registered student", trimmedEmail),
      toasts: pushToast(state, `Student account created for ${trimmedName}.`, "ok"),
    }));
    return null;
  },

  registerDevice: (form) => {
    const me = currentUser(get());
    const owner = get().users.find((u) => u.id === form.ownerId);
    if (!owner || owner.role !== "student") return "Select a student owner.";
    if (me?.role === "student" && me.id !== owner.id) return "Students may only register their own devices.";
    const mac = normalizeMac(form.mac);
    if (!mac) return "Enter a valid MAC address (12 hex digits).";
    if (get().devices.some((d) => d.mac === mac)) return "That MAC is already registered.";
    const lab = get().labs.find((l) => l.id === form.labId);
    if (!lab) return "Choose a laboratory.";
    if (me?.role === "lab_incharge" && !me.labIds.includes(lab.id)) return "That laboratory is outside your scope.";
    const device: RegisteredDevice = {
      id: uid("dev"),
      ownerId: owner.id,
      studentName: owner.name,
      studentId: owner.studentId ?? "",
      email: owner.email,
      deviceName: form.deviceName.trim() || `${owner.name.split(" ")[0]}'s ${form.deviceType}`,
      deviceType: form.deviceType,
      mac,
      labId: lab.id,
      registeredAt: new Date().toISOString(),
      approval: "pending",
      connection: "offline",
    };
    set((state) => ({
      devices: [device, ...state.devices],
      audits: audit(state, "Device registration", mac),
      toasts: pushToast(state, "Device submitted for approval.", "info"),
    }));
    return null;
  },

  approveDevice: async (deviceId, hours, policyId, activate) => {
    const me = currentUser(get());
    const device = get().devices.find((d) => d.id === deviceId);
    if (!device) return "Device not found.";
    if (!staffCanTouchLab(me, device.labId)) return "You cannot approve devices in this laboratory.";
    const policy = get().policies.find((p) => p.id === policyId);
    if (!policy) return "Policy not found.";
    const providerResult = await mockNetworkProvider.approveAccess(device, me?.name ?? "Staff");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + hours * 3_600_000).toISOString();
    let sessions = get().sessions;
    const updatedDevice: RegisteredDevice = {
      ...device,
      approval: "approved",
      policyId,
      accessExpiresAt: expiresAt,
      connection: activate ? "online" : device.connection,
      ip: activate ? device.ip ?? `10.10.${device.labId.includes("innovation") ? 21 : device.labId.includes("networks") ? 22 : 23}.1.${40 + sessions.length}` : device.ip,
    };
    if (activate) {
      const session = {
        id: uid("ses"),
        deviceId: device.id,
        labId: device.labId,
        userId: device.ownerId,
        policyId,
        startedAt: now.toISOString(),
        expiresAt,
        status: "active" as const,
        uploadMbps: policy.uploadMbps * 0.25,
        downloadMbps: policy.downloadMbps * 0.4,
        provisioning: "simulated" as const,
      };
      sessions = [session, ...sessions];
      const activateResult = await mockNetworkProvider.activateSession(updatedDevice, policy);
      set((state) => ({
        devices: state.devices.map((d) => (d.id === deviceId ? updatedDevice : d)),
        sessions,
        provisions: [provisionFrom(providerResult), provisionFrom(activateResult), ...state.provisions].slice(0, 120),
        audits: audit(state, "Approved device", device.mac, me?.name),
        toasts: pushToast(state, `Approved ${device.deviceName}.`, "ok"),
      }));
    } else {
      set((state) => ({
        devices: state.devices.map((d) => (d.id === deviceId ? updatedDevice : d)),
        provisions: [provisionFrom(providerResult), ...state.provisions].slice(0, 120),
        audits: audit(state, "Approved device", device.mac, me?.name),
        toasts: pushToast(state, `Approved ${device.deviceName} (session not activated).`, "ok"),
      }));
    }
    return null;
  },

  rejectDevice: (deviceId, reason) => {
    const me = currentUser(get());
    const device = get().devices.find((d) => d.id === deviceId);
    if (!device) return "Device not found.";
    if (!staffCanTouchLab(me, device.labId)) return "You cannot reject devices in this laboratory.";
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, approval: "rejected", connection: "offline", rejectReason: reason } : d,
      ),
      audits: audit(state, "Rejected device", device.mac, me?.name),
      toasts: pushToast(state, "Device registration rejected.", "warn"),
    }));
    return null;
  },

  revokeAccess: async (deviceId) => {
    const me = currentUser(get());
    const device = get().devices.find((d) => d.id === deviceId);
    if (!device) return "Device not found.";
    if (!staffCanTouchLab(me, device.labId) && me?.role !== "student") return "You cannot revoke this device.";
    if (me?.role === "student" && me.id !== device.ownerId) return "You can only revoke your own devices.";
    const terminate = await mockNetworkProvider.terminateSession(device);
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, approval: "revoked", connection: "offline", accessExpiresAt: undefined } : d,
      ),
      sessions: state.sessions.map((s) =>
        s.deviceId === deviceId && s.status === "active" ? { ...s, status: "revoked" as const } : s,
      ),
      provisions: [provisionFrom(terminate), ...state.provisions].slice(0, 120),
      audits: audit(state, "Revoked device access", device.mac, me?.name),
      toasts: pushToast(state, "Device access revoked in the simulator.", "warn"),
    }));
    return null;
  },

  revokeSession: async (sessionId) => {
    const me = currentUser(get());
    const session = get().sessions.find((s) => s.id === sessionId);
    if (!session) return "Session not found.";
    if (!staffCanTouchLab(me, session.labId)) return "You cannot revoke this session.";
    const device = get().devices.find((d) => d.id === session.deviceId);
    if (device) await mockNetworkProvider.terminateSession(device);
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === sessionId ? { ...s, status: "revoked" as const } : s)),
      devices: state.devices.map((d) =>
        d.id === session.deviceId ? { ...d, connection: "offline" as const } : d,
      ),
      audits: audit(state, "Revoked session", sessionId, me?.name),
      toasts: pushToast(state, "Session ended.", "warn"),
    }));
    return null;
  },

  createEvent: (payload) => {
    const me = currentUser(get());
    if (!me || (me.role !== "super_admin" && me.role !== "lab_incharge")) return "Staff access required.";
    if (!staffCanTouchLab(me, payload.labId)) return "That laboratory is outside your scope.";
    const event: UniEvent = { ...payload, id: uid("evt") };
    set((state) => ({
      events: [event, ...state.events],
      audits: audit(state, "Created event", event.name, me.name),
      toasts: pushToast(state, `Event ${event.name} created.`, "ok"),
    }));
    return null;
  },

  updateEvent: (id, payload) => {
    const me = currentUser(get());
    const existing = get().events.find((e) => e.id === id);
    if (!existing) return "Event not found.";
    if (!me || (me.role !== "super_admin" && me.role !== "lab_incharge")) return "Staff access required.";
    const labId = payload.labId ?? existing.labId;
    if (!staffCanTouchLab(me, labId)) return "That laboratory is outside your scope.";
    set((state) => ({
      events: state.events.map((e) => (e.id === id ? { ...e, ...payload } : e)),
      audits: audit(state, "Updated event", existing.name, me.name),
    }));
    return null;
  },

  registerParticipant: (eventId, input) => {
    const event = get().events.find((e) => e.id === eventId);
    if (!event) return "Event not found.";
    if (event.status === "ended") return "This event has ended.";
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (!name || !isEmail(email)) return "Enter a valid name and email.";
    const mac = input.deviceMac ? normalizeMac(input.deviceMac) : null;
    if (input.deviceMac && !mac) return "MAC address is invalid.";
    const participant: Participant = {
      id: uid("part"),
      eventId,
      name,
      email,
      studentId: input.studentId.trim() || "DEMO",
      deviceMac: mac ?? undefined,
      status: "registered",
      userId: get().users.find((u) => u.email === email)?.id,
    };
    set((state) => ({
      participants: [participant, ...state.participants],
      toasts: pushToast(state, `Registered ${name} for ${event.name}.`, "ok"),
    }));
    return null;
  },

  reviewParticipant: async (participantId, approve) => {
    const me = currentUser(get());
    const person = get().participants.find((p) => p.id === participantId);
    if (!person) return "Participant not found.";
    const event = get().events.find((e) => e.id === person.eventId);
    if (!event) return "Event not found.";
    if (!staffCanTouchLab(me, event.labId)) return "You cannot review participants for this event.";
    set((state) => ({
      participants: state.participants.map((p) =>
        p.id === participantId ? { ...p, status: approve ? "approved" : "rejected" } : p,
      ),
      toasts: pushToast(state, approve ? "Participant approved." : "Participant rejected.", approve ? "ok" : "warn"),
    }));
    return null;
  },

  importParticipants: (eventId, csv) => {
    const event = get().events.find((e) => e.id === eventId);
    if (!event) return { error: "Event not found." };
    const { rows } = parseCsv(csv);
    if (!rows.length) return { error: "No data rows found in CSV." };
    const errors: string[] = [];
    let added = 0;
    const newRows: Participant[] = [];
    for (const row of rows) {
      const name = row.name ?? row["full name"] ?? "";
      const email = (row.email ?? "").trim().toLowerCase();
      if (!name.trim() || !isEmail(email)) {
        errors.push(`Skipped row: ${email || name || "blank"}`);
        continue;
      }
      const studentId = row.student_id ?? row.studentid ?? row["student id"] ?? "IMPORT";
      const deviceMac = row.mac ? normalizeMac(row.mac) ?? undefined : undefined;
      if (row.mac && !deviceMac) errors.push(`Invalid MAC for ${email}`);
      newRows.push({
        id: uid("part"),
        eventId,
        name: name.trim(),
        email,
        studentId: studentId.trim(),
        deviceMac,
        status: "registered",
        userId: get().users.find((u) => u.email === email)?.id,
      });
      added += 1;
    }
    if (!added) return { error: "No valid participants were imported." };
    set((state) => ({
      participants: [...newRows, ...state.participants],
      toasts: pushToast(state, `Imported ${added} participants.`, "ok"),
    }));
    return { added, errors };
  },

  createStaff: (form) => {
    const me = currentUser(get());
    if (!me || me.role !== "super_admin") return "Only a super admin can create staff.";
    const email = form.email.trim().toLowerCase();
    if (!form.name.trim()) return "Enter a name.";
    if (!isEmail(email)) return "Enter a valid email.";
    if (form.password.length < 6) return "Password must be at least 6 characters.";
    if (get().users.some((u) => u.email === email)) return "Email already in use.";
    if (form.role === "student") return "Use student registration for student accounts.";
    const user: User = {
      id: uid("user"),
      name: form.name.trim(),
      email,
      role: form.role,
      labIds: form.role === "lab_incharge" ? form.labIds : get().labs.map((l) => l.id),
      active: true,
      createdAt: new Date().toISOString(),
      passDigest: digestPassword(form.password),
    };
    set((state) => ({
      users: [user, ...state.users],
      audits: audit(state, "Created staff account", email, me.name),
      toasts: pushToast(state, `Staff account created for ${user.name}.`, "ok"),
    }));
    return null;
  },

  setUserActive: (userId, active) => {
    const me = currentUser(get());
    if (!me || me.role !== "super_admin") return;
    set((state) => ({
      users: state.users.map((u) => (u.id === userId ? { ...u, active } : u)),
      audits: audit(state, active ? "Activated user" : "Deactivated user", userId, me.name),
    }));
  },

  updateLab: (id, patch) => {
    const me = currentUser(get());
    if (!me || me.role !== "super_admin") return "Only a super admin can edit laboratories.";
    if (!get().labs.some((l) => l.id === id)) return "Laboratory not found.";
    set((state) => ({
      labs: state.labs.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      audits: audit(state, "Updated laboratory", id, me.name),
    }));
    return null;
  },

  savePolicy: (policy) => {
    const me = currentUser(get());
    if (!me || me.role !== "super_admin") return "Only a super admin can edit policies.";
    if (!policy.name.trim()) return "Policy needs a name.";
    set((state) => {
      const exists = state.policies.some((p) => p.id === policy.id);
      return {
        policies: exists
          ? state.policies.map((p) => (p.id === policy.id ? policy : p))
          : [policy, ...state.policies],
        audits: audit(state, exists ? "Updated policy" : "Created policy", policy.name, me.name),
        toasts: pushToast(state, `Policy ${policy.name} saved.`, "ok"),
      };
    });
    return null;
  },

  applyPolicyToLab: async (labId, policyId) => {
    const me = currentUser(get());
    const lab = get().labs.find((l) => l.id === labId);
    const policy = get().policies.find((p) => p.id === policyId);
    if (!lab || !policy) return "Lab or policy not found.";
    if (!staffCanTouchLab(me, labId)) return "That laboratory is outside your scope.";
    const scopedDevices = get().devices.filter((d) => d.labId === labId && d.approval === "approved");
    for (const device of scopedDevices.slice(0, 3)) {
      await mockNetworkProvider.assignPolicy(device, policy);
    }
    set((state) => ({
      labs: state.labs.map((l) => (l.id === labId ? { ...l, defaultPolicyId: policyId } : l)),
      devices: state.devices.map((d) =>
        d.labId === labId && d.approval === "approved" ? { ...d, policyId } : d,
      ),
      sessions: state.sessions.map((s) =>
        s.labId === labId && s.status === "active"
          ? {
              ...s,
              policyId,
              downloadMbps: policy.downloadMbps * 0.4,
              uploadMbps: policy.uploadMbps * 0.25,
            }
          : s,
      ),
      toasts: pushToast(state, `Applied ${policy.name} to ${lab.name}.`, "ok"),
    }));
    return null;
  },

  ackAlert: (alertId) => {
    set((state) => ({
      alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
    }));
  },

  setPaused: (paused) => set({ paused }),

  setSimSpeed: (speed) => set({ simSpeed: speed }),

  injectSimLoad: () => {
    const me = currentUser(get());
    if (!me || me.role === "student") return "Simulation controls are staff-only.";
    const active = get().sessions.filter(
      (s) => s.status === "active" && staffCanTouchLab(me, s.labId),
    );
    if (!active.length) return "No active sessions in your scope.";
    set((state) => ({
      sessions: state.sessions.map((s) =>
        active.some((a) => a.id === s.id)
          ? { ...s, downloadMbps: s.downloadMbps * 1.35, uploadMbps: s.uploadMbps * 1.35 }
          : s,
      ),
      traffic: [
        ...state.traffic,
        {
          t: Date.now(),
          down: state.uplinkMbps * 0.55,
          up: state.uplinkMbps * 0.18,
          clients: active.length + 12,
          source: "simulated" as const,
        },
      ].slice(-96),
      toasts: pushToast(state, "Simulated load injected.", "warn"),
    }));
    return null;
  },

  simulateDisconnect: () => {
    const me = currentUser(get());
    if (!me || me.role === "student") return "Simulation controls are staff-only.";
    const active = get().sessions.filter(
      (s) => s.status === "active" && staffCanTouchLab(me, s.labId),
    );
    const victim = active[0];
    if (!victim) return "No active sessions in your scope.";
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === victim.id ? { ...s, status: "revoked" as const } : s)),
      devices: state.devices.map((d) => (d.id === victim.deviceId ? { ...d, connection: "offline" as const } : d)),
      toasts: pushToast(state, "One session disconnected in the simulator.", "warn"),
    }));
    return null;
  },

  flipLabAccessPoint: (labId) => {
    const me = currentUser(get());
    if (!staffCanTouchLab(me, labId)) return "That laboratory is outside your scope.";
    const ap = get().infra.find((n) => n.kind === "access_point" && n.labId === labId);
    if (!ap) return "No access point found for that lab.";
    const next = ap.status === "online" ? "offline" : "online";
    set((state) => ({
      infra: state.infra.map((n) =>
        n.id === ap.id
          ? {
              ...n,
              status: next,
              latencyMs: next === "online" ? 8 : 0,
              packetLossPct: next === "online" ? 0.2 : 100,
              uptimePct: next === "online" ? 98.5 : 0,
            }
          : n,
      ),
      toasts: pushToast(state, `${ap.name} is now ${next}.`, "info"),
    }));
    return null;
  },

  setInfraStatus: (infraId, status) => {
    const me = currentUser(get());
    const node = get().infra.find((n) => n.id === infraId);
    if (!node) return "Node not found.";
    if (me?.role === "lab_incharge" && node.labId && !me.labIds.includes(node.labId)) {
      return "That node is outside your scope.";
    }
    if (me?.role === "student") return "Students cannot change infrastructure.";
    set((state) => ({
      infra: state.infra.map((n) =>
        n.id === infraId
          ? {
              ...n,
              status,
              packetLossPct: status === "offline" ? 100 : status === "degraded" ? 2.5 : n.packetLossPct,
              latencyMs: status === "offline" ? 0 : n.latencyMs || 4,
            }
          : n,
      ),
    }));
    return null;
  },

  setFocusLab: (labId) => set({ focusLabId: labId }),

  setInstitution: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((state) => ({
      institution: trimmed,
      audits: audit(state, "Updated institution", trimmed),
    }));
  },

  setUplink: (mbps) => {
    if (!Number.isFinite(mbps) || mbps <= 0) return;
    set({ uplinkMbps: mbps });
  },

  reseed: () => {
    const snap = buildDemoCampus();
    const session = get().sessionUserId;
    set({
      ...snap,
      institution: "CampusGrid University",
      uplinkMbps: 1000,
      sessionUserId: session,
      accessToken: null,
      focusLabId: "lab-innovation",
      paused: false,
      simSpeed: 1,
      toasts: pushToast(get(), "Demo campus reseeded.", "ok"),
      guideEnabled: get().guideEnabled,
      guideActive: false,
      guideStep: 0,
    });
  },

  testLiveProvider: async () => {
    const result = await liveNetworkProvider.readStatus(get().infra);
    return result.message;
  },

  startGuide: () => set({ guideActive: true, guideStep: 0 }),

  stopGuide: () => set({ guideActive: false, guideStep: 0 }),

  nextGuideStep: () => set((state) => ({ guideStep: state.guideStep + 1 })),

  prevGuideStep: () => set((state) => ({ guideStep: Math.max(0, state.guideStep - 1) })),

  completeGuide: () => set({ guideActive: false, guideStep: 0 }),

  setGuideEnabled: (enabled) => set({ guideEnabled: enabled }),

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  refreshCampus: async () => {
    /* Browser demo: no API hydration */
  },

  tick: () => {
    const { paused, simSpeed, sessions, traffic, uplinkMbps } = get();
    if (paused) return;
    const activeCount = sessions.filter((s) => s.status === "active").length;
    const down =
      sessions
        .filter((s) => s.status === "active")
        .reduce((sum, s) => sum + s.downloadMbps, 0) +
      8 +
      Math.random() * 6 * simSpeed;
    const up =
      sessions
        .filter((s) => s.status === "active")
        .reduce((sum, s) => sum + s.uploadMbps, 0) +
      2 +
      Math.random() * 2 * simSpeed;
    const point: TrafficPoint = {
      t: Date.now(),
      down: Math.min(down, uplinkMbps * 0.92),
      up: Math.min(up, uplinkMbps * 0.35),
      clients: activeCount + 10 + Math.round(Math.random() * 4),
      source: "simulated",
    };
    const nextTraffic = [...traffic, point].slice(-96);
    const nextSessions = sessions.map((s) => {
      if (s.status !== "active") return s;
      if (new Date(s.expiresAt).getTime() < Date.now()) return { ...s, status: "expired" as const };
      return {
        ...s,
        downloadMbps: Math.max(0.5, s.downloadMbps * (0.98 + Math.random() * 0.04)),
        uploadMbps: Math.max(0.2, s.uploadMbps * (0.98 + Math.random() * 0.04)),
      };
    });
    set({ traffic: nextTraffic, sessions: nextSessions });
  },
}));

export function useMe(): User | null {
  return useLabLink((s) => s.users.find((u) => u.id === s.sessionUserId) ?? null);
}