"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { Flow } from "@/components/scenes/Flow";
import type { TopologyNode } from "@/components/scenes/topologyData";
import type { InfraDevice } from "@/types";

export type { TopologyNode } from "@/components/scenes/topologyData";
export { buildTopology } from "@/components/scenes/topologyData";

const KIND_COLOR: Record<InfraDevice["kind"], string> = {
  gateway: "#8b6bff",
  firewall: "#ff8b6b",
  core_router: "#7fb090",
  switch: "#7ee0ff",
  access_point: "#b8a2ff",
};

function NodeMesh({ node, selected, onSelect }: { node: TopologyNode; selected: boolean; onSelect: () => void }) {
  const color = node.status === "online" ? KIND_COLOR[node.kind === "endpoint" ? "access_point" : node.kind] : node.status === "degraded" ? "#ffc46b" : "#ff6b8a";
  return (
    <group position={node.position} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      {node.kind === "gateway" && <mesh><sphereGeometry args={[0.38, 24, 24]} /><meshStandardMaterial color="#140f24" emissive={color} emissiveIntensity={selected ? 1.3 : 0.7} /></mesh>}
      {node.kind === "firewall" && <mesh><octahedronGeometry args={[0.4, 0]} /><meshStandardMaterial color="#24140f" emissive={color} emissiveIntensity={selected ? 1.2 : 0.65} /></mesh>}
      {node.kind === "core_router" && <mesh><boxGeometry args={[0.7, 0.34, 0.45]} /><meshStandardMaterial color="#0d1c28" emissive={color} emissiveIntensity={selected ? 1.1 : 0.55} metalness={0.6} roughness={0.3} /></mesh>}
      {node.kind === "switch" && <mesh><boxGeometry args={[1.1, 0.16, 0.38]} /><meshStandardMaterial color="#14241c" emissive={color} emissiveIntensity={0.45} /></mesh>}
      {node.kind === "access_point" && <mesh><cylinderGeometry args={[0.28, 0.28, 0.08, 20]} /><meshStandardMaterial color="#101828" emissive={color} emissiveIntensity={selected ? 1 : 0.6} /></mesh>}
      {node.kind === "endpoint" && <mesh><boxGeometry args={[0.22, 0.14, 0.16]} /><meshStandardMaterial emissive="#d8fff8" emissiveIntensity={selected ? 1 : 0.45} color="#102030" /></mesh>}
      {selected && <mesh rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[0.48, 0.55, 28]} /><meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} /></mesh>}
      <Html position={[0, 0.55, 0]} center distanceFactor={12} zIndexRange={[10, 0]}>
        <button type="button" onClick={onSelect} className="whitespace-nowrap rounded-md border border-white/10 bg-black/75 px-1.5 py-0.5 font-mono text-[9px] text-slate-100">{node.name}</button>
      </Html>
    </group>
  );
}

export function TopologyScene({ nodes, selectedId, onSelect }: { nodes: TopologyNode[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const links = useMemo(() => nodes.filter((node) => node.parentId).map((node) => {
    const parent = nodes.find((item) => item.id === node.parentId);
    return parent ? { id: `${parent.id}-${node.id}`, from: parent.position, to: node.position, color: node.status === "offline" ? "#ff6b8a" : "#7fb090" } : null;
  }).filter((link): link is { id: string; from: [number, number, number]; to: [number, number, number]; color: string } => Boolean(link)), [nodes]);
  return (
    <Canvas camera={{ position: [0, 8, 16], fov: 46 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <color attach="background" args={["#07110d"]} />
      <fog attach="fog" args={["#07110d", 18, 42]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 10, 6]} intensity={1} />
      <gridHelper args={[40, 40, "#16324d", "#0c1a2c"]} />
      {links.map((link) => <Flow key={link.id} from={link.from} to={link.to} color={link.color} lift={0.8} radius={0.018} />)}
      {nodes.map((node) => <NodeMesh key={node.id} node={node} selected={node.id === selectedId} onSelect={() => onSelect(node.id)} />)}
      <OrbitControls enablePan maxPolarAngle={Math.PI / 2.1} minDistance={6} maxDistance={28} target={[0, 1, 2]} />
    </Canvas>
  );
}
