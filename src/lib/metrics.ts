import type { InfraDevice, Laboratory, NetworkSession, RegisteredDevice, UniEvent, User } from "@/types";

export interface DashboardMetrics {
  students: number;
  connectedDevices: number;
  activeLabs: number;
  onlineAccessPoints: number;
  uptimePct: number;
  downlinkMbps: number;
  uplinkUsedMbps: number;
  utilizationPct: number;
  pendingApprovals: number;
  activeEvents: number;
  openAlerts: number;
  source: "simulated";
}

export function labStatus(labId: string, infra: InfraDevice[]): "online" | "degraded" | "offline" {
  const aps = infra.filter((item) => item.kind === "access_point" && item.labId === labId);
  if (!aps.length || aps.every((ap) => ap.status === "offline")) return "offline";
  if (aps.some((ap) => ap.status !== "online")) return "degraded";
  const locals = infra.filter((item) => item.labId === labId);
  if (locals.some((item) => item.status === "offline")) return "degraded";
  return "online";
}

export function activeSessions(sessions: NetworkSession[]): NetworkSession[] {
  return sessions.filter((session) => session.status === "active" && new Date(session.expiresAt).getTime() > Date.now());
}

export function summarize(input: {
  users: User[];
  labs: Laboratory[];
  infra: InfraDevice[];
  devices: RegisteredDevice[];
  sessions: NetworkSession[];
  events: UniEvent[];
  openAlerts: number;
  uplinkMbps: number;
  labIds?: Set<string>;
}): DashboardMetrics {
  const labIds = input.labIds;
  const inScope = <T extends { labId?: string }>(row: T) => !labIds || (row.labId ? labIds.has(row.labId) : true);
  const devices = input.devices.filter((device) => inScope(device));
  const sessions = activeSessions(input.sessions).filter((session) => inScope(session));
  const infra = input.infra.filter((item) => (item.labId ? inScope(item) : !labIds));
  const labs = input.labs.filter((lab) => !labIds || labIds.has(lab.id));
  const aps = infra.filter((item) => item.kind === "access_point");
  const uptimePool = infra.filter((item) => item.status !== "offline");
  const uptimePct = uptimePool.length
    ? uptimePool.reduce((sum, item) => sum + item.uptimePct, 0) / uptimePool.length
    : 0;
  const downlinkMbps = sessions.reduce((sum, session) => sum + session.downloadMbps, 0);
  const uplinkUsedMbps = sessions.reduce((sum, session) => sum + session.uploadMbps, 0);
  const capacity = Math.max(input.uplinkMbps, 1);
  return {
    students: input.labIds
      ? new Set(devices.map((device) => device.ownerId)).size
      : input.users.filter((user) => user.role === "student" && user.active).length,
    connectedDevices: sessions.length,
    activeLabs: labs.filter((lab) => labStatus(lab.id, input.infra) === "online").length,
    onlineAccessPoints: aps.filter((ap) => ap.status === "online").length,
    uptimePct,
    downlinkMbps,
    uplinkUsedMbps,
    utilizationPct: ((downlinkMbps + uplinkUsedMbps) / capacity) * 100,
    pendingApprovals: devices.filter((device) => device.approval === "pending").length,
    activeEvents: input.events.filter((event) => (!labIds || labIds.has(event.labId)) && event.status === "live").length,
    openAlerts: input.openAlerts,
    source: "simulated",
  };
}

export function labUtilization(lab: Laboratory, sessions: NetworkSession[]): number {
  const active = activeSessions(sessions).filter((session) => session.labId === lab.id).length;
  return lab.capacity ? (active / lab.capacity) * 100 : 0;
}
