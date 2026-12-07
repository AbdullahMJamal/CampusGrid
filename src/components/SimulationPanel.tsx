"use client";

import { useMemo, useState } from "react";

import Link from "next/link";
import { Notice, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";

/** Working simulator controls for staff desks — pause, speed, load, disconnect, AP flip. */
export function SimulationPanel({ compact = false }: { compact?: boolean }) {
  const me = useMe();
  const paused = useLabLink((s) => s.paused);
  const simSpeed = useLabLink((s) => s.simSpeed);
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const sessions = useLabLink((s) => s.sessions);
  const setPaused = useLabLink((s) => s.setPaused);
  const setSimSpeed = useLabLink((s) => s.setSimSpeed);
  const injectSimLoad = useLabLink((s) => s.injectSimLoad);
  const simulateDisconnect = useLabLink((s) => s.simulateDisconnect);
  const flipLabAccessPoint = useLabLink((s) => s.flipLabAccessPoint);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const scopedLabs = useMemo(() => {
    if (!me || me.role === "student") return [];
    if (me.role === "super_admin") return labs;
    return labs.filter((lab) => me.labIds.includes(lab.id));
  }, [labs, me]);

  const liveCount = useMemo(() => {
    if (!me || me.role === "student") return 0;
    return sessions.filter((session) => {
      if (session.status !== "active") return false;
      return me.role === "super_admin" || me.labIds.includes(session.labId);
    }).length;
  }, [me, sessions]);

  if (!me || me.role === "student") return null;

  const run = (fn: () => string | null, ok: string) => {
    const result = fn();
    if (result) {
      setErr(result);
      setMsg(null);
    } else {
      setErr(null);
      setMsg(ok);
    }
  };

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--amber)]">Simulation mode</p>
          <h2 className="font-display text-xl text-ink">Campus simulator</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            These controls only move demo telemetry. No physical access point, switch, or controller is contacted.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Pill tone="amber">demo only</Pill>
          <Pill tone={paused ? "rose" : "cyan"}>{paused ? "paused" : "running"}</Pill>
          <Pill>{simSpeed}× speed</Pill>
          <Pill tone="slate">{liveCount} live sessions</Pill>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={paused ? "btn-primary" : "btn-ghost"} onClick={() => setPaused(!paused)}>
          {paused ? "Resume ticker" : "Pause ticker"}
        </button>
        {([1, 2, 4] as const).map((speed) => (
          <button
            key={speed}
            type="button"
            className={simSpeed === speed ? "btn-primary" : "btn-ghost"}
            onClick={() => setSimSpeed(speed)}
          >
            {speed}×
          </button>
        ))}
        <button
          type="button"
          className="btn-ghost"
          onClick={() => run(injectSimLoad, "Traffic burst applied to sessions in your scope.")}
        >
          Inject load
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => run(simulateDisconnect, "One simulated session was disconnected.")}
        >
          Simulate disconnect
        </button>
      </div>

      {!compact && (
        <div className="mt-4">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Flip access point · {me.role === "lab_incharge" ? "assigned labs only" : "campus-wide"}
          </p>
          <div className="flex flex-wrap gap-2">
            {scopedLabs.map((lab) => {
              const ap = infra.find((item) => item.kind === "access_point" && item.labId === lab.id);
              const online = ap?.status === "online";
              return (
                <button
                  key={lab.id}
                  type="button"
                  className="btn-ghost"
                  disabled={!ap}
                  onClick={() => run(
                    () => flipLabAccessPoint(lab.id),
                    `${lab.code} access point toggled in the simulator.`,
                  )}
                >
                  {lab.code} AP · {online ? "online" : ap ? ap.status : "none"}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">
            Full node status lives in <Link className="text-[var(--leaf)]" href="/labs">Laboratories</Link>
            {me.role === "super_admin" && (
              <>
                {" "}and campus gear in <Link className="text-[var(--leaf)]" href="/topology">Topology</Link>
              </>
            )}
            .
          </p>
        </div>
      )}

      {(msg || err) && (
        <div className="mt-3">
          <Notice tone={err ? "err" : "ok"}>{err ?? msg}</Notice>
        </div>
      )}
    </Panel>
  );
}
