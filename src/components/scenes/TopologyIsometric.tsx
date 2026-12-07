"use client";

import type { TopologyNode } from "@/components/scenes/topologyData";

const KIND_FILL: Record<string, string> = {
  gateway: "#5b4d9a",
  firewall: "#b86b55",
  core_router: "#2d5a43",
  switch: "#1f6f7a",
  access_point: "#4a6088",
  endpoint: "#3d6b55",
};

function project(x: number, z: number, y = 0) {
  // Isometric projection into viewBox space
  const px = 450 + x * 26 - z * 10;
  const py = 70 + z * 30 - y * 18;
  return { x: px, y: py };
}

function BuildingBlock({
  x,
  y,
  w,
  d,
  h,
  fill,
  stroke,
}: {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  fill: string;
  stroke: string;
}) {
  const top = `${x},${y - h} ${x + w},${y - h - d * 0.35} ${x + w + d * 0.7},${y - h} ${x + d * 0.7},${y - h + d * 0.35}`;
  const left = `${x},${y - h} ${x + d * 0.7},${y - h + d * 0.35} ${x + d * 0.7},${y + d * 0.35} ${x},${y}`;
  const right = `${x + d * 0.7},${y - h + d * 0.35} ${x + w + d * 0.7},${y - h} ${x + w + d * 0.7},${y} ${x + d * 0.7},${y + d * 0.35}`;
  return (
    <g>
      <polygon points={left} fill={fill} opacity={0.72} stroke={stroke} strokeWidth={0.8} />
      <polygon points={right} fill={fill} opacity={0.92} stroke={stroke} strokeWidth={0.8} />
      <polygon points={top} fill={fill} opacity={1} stroke={stroke} strokeWidth={0.8} />
    </g>
  );
}

export function TopologyIsometric({
  nodes,
  selectedId,
  onSelect,
}: {
  nodes: TopologyNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <svg viewBox="0 0 900 520" className="h-full w-full bg-[#07110d]" role="img" aria-label="3D campus topology path">
      <defs>
        <linearGradient id="topo-floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0a1a14" />
          <stop offset="100%" stopColor="#050c09" />
        </linearGradient>
        <pattern id="topo-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#143024" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="900" height="520" fill="url(#topo-floor)" />
      <rect width="900" height="520" fill="url(#topo-grid)" opacity={0.55} />

      {nodes
        .filter((n) => n.parentId)
        .map((node) => {
          const parent = byId.get(node.parentId!);
          if (!parent) return null;
          const a = project(parent.position[0], parent.position[2], 1);
          const b = project(node.position[0], node.position[2], 1);
          const offline = node.status === "offline";
          return (
            <path
              key={`${parent.id}-${node.id}`}
              d={`M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y + 18}, ${(a.x + b.x) / 2} ${b.y - 18}, ${b.x} ${b.y}`}
              fill="none"
              stroke={offline ? "#ff6b8a" : "#7fb090"}
              strokeOpacity={offline ? 0.85 : 0.55}
              strokeWidth={offline ? 2.4 : 1.8}
            />
          );
        })}

      {nodes.map((node) => {
        const { x, y } = project(node.position[0], node.position[2], 1);
        const selected = node.id === selectedId;
        const fill = node.status === "offline" ? "#ff6b8a" : KIND_FILL[node.kind] ?? "#2d5a43";
        const stroke = selected ? "#ffffff" : "#cfe6d8";
        const isBuilding = node.kind === "switch" || node.kind === "core_router" || node.kind === "firewall" || node.kind === "gateway";
        const w = node.kind === "switch" ? 34 : node.kind === "endpoint" ? 10 : 22;
        const d = node.kind === "switch" ? 18 : 12;
        const h = node.kind === "gateway" || node.kind === "firewall" ? 28 : node.kind === "switch" ? 36 : node.kind === "endpoint" ? 10 : 20;
        return (
          <g key={node.id} className="cursor-pointer" onClick={() => onSelect(node.id)}>
            {isBuilding ? (
              <BuildingBlock x={x - w / 2} y={y} w={w} d={d} h={h} fill={fill} stroke={stroke} />
            ) : (
              <>
                <ellipse cx={x} cy={y + 4} rx={10} ry={4} fill="#000" opacity={0.35} />
                <circle cx={x} cy={y - 2} r={node.kind === "endpoint" ? 5 : 8} fill={fill} stroke={stroke} strokeWidth={selected ? 2 : 1} />
              </>
            )}
            <text x={x} y={y + 22} textAnchor="middle" fill="#d7ebe0" fontSize={10} fontFamily="ui-monospace, monospace">
              {node.name}
            </text>
          </g>
        );
      })}

      <g>
        <rect x={16} y={16} width={210} height={28} rx={10} fill="#12261c" stroke="#7fb090" strokeOpacity={0.35} />
        <text x={28} y={34} fill="#e8f2ec" fontSize={12} fontFamily="ui-monospace, monospace">
          3D path · buildings linked
        </text>
      </g>
    </svg>
  );
}
