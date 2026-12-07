"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "framer-motion";

/** Full-bleed campus aerial with light 3D mouse parallax for auth pages. */
export function CampusBackdrop({
  children,
  blur = false,
}: {
  children: ReactNode;
  /** Soften the photo behind glass cards. */
  blur?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 60, damping: 18, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 60, damping: 18, mass: 0.6 });
  const rotateX = useTransform(y, [-0.5, 0.5], [3.2, -3.2]);
  const rotateY = useTransform(x, [-0.5, 0.5], [-4.5, 4.5]);
  const shiftX = useTransform(x, [-0.5, 0.5], ["2.4%", "-2.4%"]);
  const shiftY = useTransform(y, [-0.5, 0.5], ["2%", "-2%"]);
  const transform = useMotionTemplate`translate3d(${shiftX}, ${shiftY}, 0) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.12)`;

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    rawX.set((event.clientX - box.left) / box.width - 0.5);
    rawY.set((event.clientY - box.top) / box.height - 0.5);
  };

  return (
    <div
      ref={stageRef}
      className="auth-shell relative min-h-screen overflow-hidden bg-[#0b1612]"
      style={{ perspective: "1600px" }}
      onMouseMove={onMove}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
    >
      <motion.div
        className="pointer-events-none absolute inset-[-8%] will-change-transform"
        style={{ transform, transformStyle: "preserve-3d" }}
        animate={{ scale: [1.12, 1.15, 1.12] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      >
        <img
          src="/campus-aerial.jpg?v=campus-clean1"
          alt=""
          className={`h-full w-full object-cover object-[42%_40%] ${blur ? "scale-105 blur-[8px]" : ""}`}
          draggable={false}
        />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[rgba(11,36,24,0.58)] via-[rgba(11,36,24,0.2)] to-[rgba(11,36,24,0.42)]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(11,36,24,0.78)] via-transparent to-[rgba(11,36,24,0.28)]" />
      {blur && <div className="pointer-events-none absolute inset-0 bg-[rgba(11,36,24,0.22)] backdrop-blur-[1.5px]" />}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
