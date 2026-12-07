"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "framer-motion";

/** Full-bleed isometric campus hero used by the guest-access landing. */
export function PortalBackdrop({ children }: { children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 55, damping: 18, mass: 0.55 });
  const y = useSpring(rawY, { stiffness: 55, damping: 18, mass: 0.55 });
  const shiftX = useTransform(x, [-0.5, 0.5], ["1.4%", "-1.4%"]);
  const shiftY = useTransform(y, [-0.5, 0.5], ["1.0%", "-1.0%"]);
  const transform = useMotionTemplate`translate3d(${shiftX}, ${shiftY}, 0) scale(1.05)`;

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
      style={{ perspective: "1400px" }}
      onMouseMove={onMove}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
    >
      <motion.div
        className="pointer-events-none absolute inset-[-3%] will-change-transform"
        style={{ transform }}
        animate={{ scale: [1.05, 1.08, 1.05] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      >
        <img
          src="/portal-hero.jpg?v=campus-clean1"
          alt="Campus aerial operations view"
          className="h-full w-full object-cover object-[48%_42%]"
          draggable={false}
        />
      </motion.div>
      {/* Soft left for copy; keep campus architecture bright through the mid frame */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[rgba(8,18,14,0.55)] via-[rgba(8,18,14,0.14)] to-transparent lg:from-[rgba(8,18,14,0.48)] lg:via-[rgba(8,18,14,0.08)] lg:to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(8,18,14,0.72)] via-[rgba(8,18,14,0.12)] to-[rgba(8,18,14,0.18)]" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
