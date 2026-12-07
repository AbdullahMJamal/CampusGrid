"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { motion } from "framer-motion";
import { CampusBackdrop } from "@/components/CampusBackdrop";
import { apiEnabled } from "@/lib/api";

export function AuthShell({
  children,
  kicker,
  headline,
  copy,
}: {
  children: ReactNode;
  kicker?: string;
  headline?: string;
  copy?: string;
}) {
  const live = apiEnabled();
  const resolvedKicker = kicker ?? (live ? "CampusGrid · temporary access" : "CampusGrid · temporary access");
  const resolvedHeadline = headline ?? "Create your student account.";
  const resolvedCopy =
    copy ??
    (live
      ? "Register, then submit a device MAC so staff can grant temporary lab or event internet access."
      : "Create an account, register a device, and get a timed session — temporary access without a walk to IT.");

  return (
    <CampusBackdrop blur>
      <div className="grid min-h-screen items-end gap-10 px-5 py-10 lg:grid-cols-2 lg:items-center lg:gap-14 lg:px-12 lg:py-14">
        <motion.div
          className="max-w-lg pb-2 lg:pb-8"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link
            href="/"
            className="font-mono text-[11px] uppercase tracking-[0.26em] text-white/90 transition hover:text-[var(--sage)]"
          >
            {resolvedKicker}
          </Link>
          <h1 className="mt-5 font-display text-[3.05rem] leading-[0.98] text-white sm:text-[3.55rem]">
            {resolvedHeadline}
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[rgba(232,242,236,0.84)]">
            {resolvedCopy}
          </p>
        </motion.div>
        <div className="flex justify-center lg:justify-end">{children}</div>
      </div>
    </CampusBackdrop>
  );
}
