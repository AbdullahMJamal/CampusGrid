"use client";

import { useMemo } from "react";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useLabLink, useMe } from "@/data/store";
import { guideStepsFor } from "@/lib/guide";

export function TutorialGuide() {
  const me = useMe();
  const router = useRouter();
  const active = useLabLink((s) => s.guideActive);
  const step = useLabLink((s) => s.guideStep);
  const next = useLabLink((s) => s.nextGuideStep);
  const prev = useLabLink((s) => s.prevGuideStep);
  const complete = useLabLink((s) => s.completeGuide);
  const stop = useLabLink((s) => s.stopGuide);

  const steps = useMemo(() => (me ? guideStepsFor(me.role) : []), [me]);
  if (!me || !active || !steps.length) return null;

  const current = steps[Math.min(step, steps.length - 1)];
  const last = step >= steps.length - 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-end justify-center p-4 md:items-center md:justify-end md:p-8">
      <div className="pointer-events-auto glass w-full max-w-md rounded-3xl border-[rgba(45,90,67,0.3)] p-5 shadow-glow">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--leaf)]">
              Interactive tutorial · step {Math.min(step + 1, steps.length)}/{steps.length}
            </p>
            <h2 className="mt-1 font-display text-2xl text-ink">{current.title}</h2>
          </div>
          <button type="button" className="btn-ghost px-2" aria-label="Close tutorial" onClick={stop}><X size={16} /></button>
        </div>
        <p className="text-sm text-[var(--muted)]">{current.body}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {step > 0 && <button type="button" className="btn-ghost" onClick={prev}>Back</button>}
          {!last ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (current.route) router.push(current.route);
                next();
              }}
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (current.route) router.push(current.route);
                complete();
              }}
            >
              Finish tour
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={complete}>Skip for this account</button>
        </div>
      </div>
    </div>
  );
}
