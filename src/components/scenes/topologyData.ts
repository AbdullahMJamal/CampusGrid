import type { InfraDevice, RegisteredDevice } from "@/types";

export interface TopologyNode {
  id: string;
  name: string;
  kind: InfraDevice["kind"] | "endpoint";
  status: "online" | "degraded" | "offline";
  position: [number, number, number];
  parentId?: string;
  detail: InfraDevice | RegisteredDevice;
}

export function buildTopology(infra: InfraDevice[], devices: RegisteredDevice[]): TopologyNode[] {
  const nodes: TopologyNode[] = [];
  const coreZ: Record<string, number> = { gateway: -9, firewall: -6, core_router: -3 };
  infra.filter((item) => !item.labId).forEach((item) => {
    nodes.push({
      id: item.id,
      name: item.name,
      kind: item.kind,
      status: item.status,
      position: [0, 1.2, coreZ[item.kind] ?? 0],
      parentId: item.kind === "firewall" ? "gw-1" : item.kind === "core_router" ? "fw-1" : undefined,
      detail: item,
    });
  });
  const switches = infra.filter((item) => item.kind === "switch");
  switches.forEach((item, index) => {
    const x = (index - (switches.length - 1) / 2) * 5;
    nodes.push({ id: item.id, name: item.name, kind: item.kind, status: item.status, position: [x, 1, 1.5], parentId: "cr-1", detail: item });
  });
  const aps = infra.filter((item) => item.kind === "access_point");
  aps.forEach((item, index) => {
    const parent = switches.find((sw) => sw.labId === item.labId);
    const x = (index - (aps.length - 1) / 2) * 3.1;
    nodes.push({ id: item.id, name: item.name, kind: item.kind, status: item.status, position: [x, 1, 5], parentId: parent?.id, detail: item });
  });
  const online = devices.filter((device) => device.connection === "online").slice(0, 24);
  online.forEach((device, index) => {
    const parent = aps.find((ap) => ap.labId === device.labId && ap.status === "online") ?? aps.find((ap) => ap.labId === device.labId);
    const col = index % 12;
    const row = Math.floor(index / 12);
    nodes.push({
      id: device.id,
      name: device.deviceName,
      kind: "endpoint",
      status: "online",
      position: [-8 + col * 1.45, 0.45, 8.2 + row * 1.3],
      parentId: parent?.id,
      detail: device,
    });
  });
  return nodes;
}

