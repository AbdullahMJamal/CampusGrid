"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Flow } from "@/components/scenes/Flow";
import { labStatus } from "@/lib/metrics";
import type { InfraDevice, Laboratory, RegisteredDevice } from "@/types";

const STATUS = { online: "#7fb090", degraded: "#ffc46b", offline: "#ff6b8a" };

function facade(seed: string, tint: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 168;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#07111c";
  ctx.fillRect(0, 0, 128, 168);
  let n = 7;
  for (const char of seed) n = (n * 33 + char.charCodeAt(0)) % 997;
  for (let y = 12; y < 156; y += 18) {
    for (let x = 10; x < 118; x += 16) {
      n = (n * 17 + 5) % 100;
      ctx.globalAlpha = n > 28 ? 0.9 : 0.18;
      ctx.fillStyle = tint;
      ctx.fillRect(x, y, 8, 11);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Building({ lab, selected, status, onSelect }: { lab: Laboratory; selected: boolean; status: keyof typeof STATUS; onSelect: () => void }) {
  const tint = STATUS[status];
  const texture = useMemo(() => facade(lab.id, tint), [lab.id, tint]);
  const width = lab.id.endsWith("robotics") ? 3.2 : 3.8;
  const height = lab.id.endsWith("networks") ? 2.5 : 3.1;
  const depth = 2.6;
  return (
    <group position={lab.position}>
      <mesh position={[0, height / 2, 0]} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={texture ?? undefined} emissive={tint} emissiveIntensity={selected ? 0.55 : 0.18} color="#9fb4c9" metalness={0.45} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, selected ? 2.45 : 2.25, 40]} />
        <meshBasicMaterial color={tint} transparent opacity={selected ? 0.9 : 0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, height + 0.28, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.7, 8]} />
        <meshStandardMaterial color="#1b2838" />
      </mesh>
      <mesh position={[0, height + 0.66, 0]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshBasicMaterial color={tint} />
      </mesh>
      <Html position={[0, height + 1.15, 0]} center distanceFactor={14} zIndexRange={[20, 0]}>
        <button type="button" onClick={onSelect} className="min-w-36 rounded-xl border border-[rgba(127,176,144,0.25)] bg-[#0a140e]/90 px-3 py-2 text-left shadow-glow">
          <div className="font-display text-sm text-white">{lab.name}</div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: tint }}>{status} · VLAN {lab.vlanId}</div>
        </button>
      </Html>
    </group>
  );
}

function Core() {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.35;
  });
  return (
    <group>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[1.35, 1.6, 0.7, 6]} />
        <meshStandardMaterial color="#10192b" emissive="#123044" emissiveIntensity={0.4} metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#0d1f18" emissive="#7fb090" emissiveIntensity={1.4} />
      </mesh>
      <mesh ref={ring} position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.85, 0.015, 8, 48]} />
        <meshBasicMaterial color="#8b6bff" />
      </mesh>
      <pointLight position={[0, 2.2, 0]} color="#7fb090" intensity={6} distance={16} />
    </group>
  );
}

function CameraRig({ focus, enabled }: { focus: [number, number, number] | null; enabled: boolean }) {
  const controls = useThree((state) => state.controls) as { target: THREE.Vector3 } | null;
  const from = useRef<THREE.Vector3 | null>(null);
  const started = useRef(0);
  const key = focus ? focus.join(":") : "home";
  useEffect(() => {
    from.current = null;
    started.current = performance.now();
  }, [key]);
  useFrame(({ camera }) => {
    if (!enabled) return;
    const elapsed = (performance.now() - started.current) / 1000;
    if (elapsed > 1) return;
    const dest = focus ? new THREE.Vector3(focus[0] + 6.2, 5.4, focus[2] + 6.2) : new THREE.Vector3(16, 11, 16);
    const look = focus ? new THREE.Vector3(focus[0], 1.4, focus[2]) : new THREE.Vector3(0, 0.8, 0);
    if (!from.current) from.current = camera.position.clone();
    const t = 1 - (1 - Math.min(1, elapsed)) ** 3;
    camera.position.lerpVectors(from.current, dest, t);
    if (controls?.target) controls.target.lerp(look, 0.15);
  });
  return null;
}

function Endpoint({ device, position, selected, onSelect }: { device: RegisteredDevice; position: [number, number, number]; selected: boolean; onSelect: () => void }) {
  const online = device.connection === "online";
  const color = online ? "#b8fff2" : "#6d7c90";
  return (
    <group position={position} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[1.15, 0.08, 0.55]} />
        <meshStandardMaterial color="#162033" />
      </mesh>
      {device.deviceType === "laptop" ? (
        <group position={[0, 0.58, 0]}>
          <mesh position={[0, 0.04, 0.05]}>
            <boxGeometry args={[0.46, 0.04, 0.32]} />
            <meshStandardMaterial color="#223044" />
          </mesh>
          <mesh position={[0, 0.18, -0.08]} rotation={[-0.5, 0, 0]}>
            <boxGeometry args={[0.46, 0.28, 0.02]} />
            <meshStandardMaterial emissive={color} emissiveIntensity={online ? 0.9 : 0.15} color="#0b1522" />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 0.58, 0]}>
          <boxGeometry args={[device.deviceType === "phone" ? 0.16 : 0.28, 0.28, 0.04]} />
          <meshStandardMaterial emissive={color} emissiveIntensity={online ? 0.8 : 0.1} color="#0b1522" />
        </mesh>
      )}
      {selected && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.42, 24]} />
          <meshBasicMaterial color="#7fb090" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function Interior({ lab, devices, infra, selectedId, onSelect }: { lab: Laboratory; devices: RegisteredDevice[]; infra: InfraDevice[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const shown = devices.slice(0, 18);
  const ap = infra.find((item) => item.kind === "access_point" && item.labId === lab.id);
  const sw = infra.find((item) => item.kind === "switch" && item.labId === lab.id);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[16, 10]} />
        <meshStandardMaterial color="#09111d" />
      </mesh>
      <mesh position={[0, 1.6, -4.9]}>
        <boxGeometry args={[16, 3.2, 0.08]} />
        <meshStandardMaterial color="#0c1728" emissive="#123" emissiveIntensity={0.3} />
      </mesh>
      <group position={[-6.2, 0, -1]}>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[0.9, 1.4, 0.55]} />
          <meshStandardMaterial color="#121c2e" metalness={0.5} roughness={0.35} />
        </mesh>
        {Array.from({ length: 6 }, (_, index) => (
          <mesh key={index} position={[-0.25 + (index % 3) * 0.22, 0.95 - Math.floor(index / 3) * 0.28, 0.28]}>
            <boxGeometry args={[0.12, 0.08, 0.02]} />
            <meshBasicMaterial color={index % 2 ? "#7fb090" : "#2d5a43"} />
          </mesh>
        ))}
        <Html position={[0, 1.6, 0]} center>
          <div className="rounded-md bg-black/70 px-2 py-1 font-mono text-[10px] text-[var(--mint)]">{sw?.name ?? "Switch"}</div>
        </Html>
      </group>
      <group position={[-6.2, 0, 1.1]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.8, 0.5, 0.5]} />
          <meshStandardMaterial color="#1c3328" emissive="#7fb090" emissiveIntensity={0.15} />
        </mesh>
        <mesh position={[-0.15, 0.95, 0]}><cylinderGeometry args={[0.02, 0.02, 0.4, 6]} /><meshStandardMaterial color="#9fb4c9" /></mesh>
        <mesh position={[0.15, 0.95, 0]}><cylinderGeometry args={[0.02, 0.02, 0.4, 6]} /><meshStandardMaterial color="#9fb4c9" /></mesh>
        <Html position={[0, 1.35, 0]} center>
          <div className="rounded-md bg-black/70 px-2 py-1 font-mono text-[10px] text-[var(--mint)]">Lab router</div>
        </Html>
      </group>
      <group position={[0, 2.55, 0]}>
        <mesh>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 24]} />
          <meshStandardMaterial color="#14241c" emissive={ap?.status === "online" ? "#7fb090" : "#ff6b8a"} emissiveIntensity={0.8} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.012, 8, 40]} />
          <meshBasicMaterial color={ap?.status === "online" ? "#7fb090" : "#ff6b8a"} />
        </mesh>
        <Html position={[0.9, 0.2, 0]} center>
          <div className="rounded-md bg-black/70 px-2 py-1 font-mono text-[10px] text-[var(--mint)]">{ap?.name ?? "Access point"} · {ap?.status ?? "missing"}</div>
        </Html>
      </group>
      {shown.map((device, index) => {
        const col = index % 6;
        const row = Math.floor(index / 6);
        const position: [number, number, number] = [-4.2 + col * 1.7, 0, -1.2 + row * 2.1];
        return (
          <group key={device.id}>
            <Endpoint device={device} position={position} selected={selectedId === device.id} onSelect={() => onSelect(device.id)} />
            {device.connection === "online" && <Flow from={[0, 2.5, 0]} to={[position[0], 0.7, position[2]]} lift={0.4} radius={0.012} />}
          </group>
        );
      })}
      <Flow from={[-6.2, 1.1, 1.1]} to={[-6.2, 0.9, -1]} color="#8b6bff" lift={0.4} radius={0.015} packets={false} />
      <Flow from={[-6.2, 1.2, -1]} to={[0, 2.4, 0]} color="#7fb090" lift={0.6} radius={0.015} />
    </group>
  );
}

export function CampusScene({
  labs,
  infra,
  devices,
  focusId,
  interior,
  selectedDeviceId,
  onSelectLab,
  onSelectDevice,
  compact = false,
}: {
  labs: Laboratory[];
  infra: InfraDevice[];
  devices: RegisteredDevice[];
  focusId: string | null;
  interior: boolean;
  selectedDeviceId: string | null;
  onSelectLab: (id: string) => void;
  onSelectDevice: (id: string) => void;
  compact?: boolean;
}) {
  const focus = labs.find((lab) => lab.id === focusId) ?? null;
  const interiorDevices = devices.filter((device) => device.labId === focusId);
  return (
    <Canvas camera={{ position: [16, 11, 16], fov: 42 }} dpr={compact ? [1, 1.25] : [1, 1.6]} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <color attach="background" args={["#07110d"]} />
      <fog attach="fog" args={["#07110d", 22, 58]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[8, 14, 6]} intensity={1.15} color="#d7e8ff" />
      {interior && focus ? (
        <>
          <Interior lab={focus} devices={interiorDevices} infra={infra} selectedId={selectedDeviceId} onSelect={onSelectDevice} />
          <OrbitControls enablePan maxPolarAngle={Math.PI / 2.05} minDistance={4} maxDistance={18} target={[0, 1, 0]} />
        </>
      ) : (
        <>
          <gridHelper args={[70, 70, "#16324d", "#0c1a2c"]} position={[0, 0, 0]} />
          <Core />
          {labs.map((lab) => (
            <Building key={lab.id} lab={lab} selected={lab.id === focusId} status={labStatus(lab.id, infra)} onSelect={() => onSelectLab(lab.id)} />
          ))}
          {labs.map((lab) => (
            <Flow key={lab.id} from={[0, 1.2, 0]} to={[lab.position[0], 2.2, lab.position[2]]} color={STATUS[labStatus(lab.id, infra)]} packets={!compact} />
          ))}
          <OrbitControls enablePan maxPolarAngle={Math.PI / 2.15} minDistance={7} maxDistance={36} />
          <CameraRig focus={focus ? focus.position : null} enabled={!compact} />
        </>
      )}
    </Canvas>
  );
}
