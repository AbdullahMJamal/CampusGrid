"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

function Orb() {
  const group = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = 48;
  const seeds = useMemo(() => Array.from({ length: count }, (_, index) => ({
    radius: 1.6 + (index % 5) * 0.28,
    tilt: index * 0.37,
    speed: 0.15 + (index % 4) * 0.04,
    y: ((index % 9) - 4) * 0.18,
  })), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (group.current) group.current.rotation.y = t * 0.08;
    const inst = mesh.current;
    if (!inst) return;
    seeds.forEach((seed, index) => {
      const angle = t * seed.speed + seed.tilt;
      dummy.position.set(Math.cos(angle) * seed.radius, seed.y + Math.sin(t + index) * 0.08, Math.sin(angle) * seed.radius);
      dummy.scale.setScalar(index % 6 === 0 ? 0.16 : 0.08);
      dummy.updateMatrix();
      inst.setMatrixAt(index, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#0d1f18" emissive="#7fb090" emissiveIntensity={0.7} metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh>
        <torusGeometry args={[1.35, 0.012, 12, 80]} />
        <meshBasicMaterial color="#8b6bff" transparent opacity={0.8} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#d7f7ff" />
      </instancedMesh>
      <pointLight position={[2, 2, 3]} color="#7fb090" intensity={12} distance={12} />
      <pointLight position={[-3, -1, 2]} color="#8b6bff" intensity={8} distance={10} />
    </group>
  );
}

export function LoginScene() {
  return (
    <Canvas camera={{ position: [0, 0.2, 5.2], fov: 48 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <color attach="background" args={["#0a140e"]} />
      <ambientLight intensity={0.35} />
      <Orb />
    </Canvas>
  );
}
