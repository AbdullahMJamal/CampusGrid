"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export function Flow({
  from,
  to,
  color = "#7fb090",
  lift = 1.4,
  radius = 0.03,
  packets = true,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color?: string;
  lift?: number;
  radius?: number;
  packets?: boolean;
}) {
  const [x1, y1, z1] = from;
  const [x2, y2, z2] = to;
  const curve = useMemo(() => {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += lift;
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [x1, y1, z1, x2, y2, z2, lift]);
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!packets) return;
    const t = clock.elapsedTime * 0.22;
    a.current?.position.copy(curve.getPoint(t % 1));
    b.current?.position.copy(curve.getPoint((t + 0.45) % 1));
  });
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 28, radius, 5, false]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} />
      </mesh>
      {packets && (
        <>
          <mesh ref={a}>
            <sphereGeometry args={[radius * 2.4, 10, 10]} />
            <meshBasicMaterial color="#f4fdff" />
          </mesh>
          <mesh ref={b}>
            <sphereGeometry args={[radius * 1.8, 10, 10]} />
            <meshBasicMaterial color={color} />
          </mesh>
        </>
      )}
    </group>
  );
}
