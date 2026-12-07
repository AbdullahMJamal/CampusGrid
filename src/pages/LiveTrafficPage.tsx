"use client";

import { useMemo } from "react";

import Link from "next/link";
import { TrafficChart } from "@/components/Charts";
import { Notice, PageHeader, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatMbps, formatWhen } from "@/lib/format";
import { activeSessions, labStatus } from "@/lib/metrics";

export function LiveTrafficPage() {
  const me = useMe();
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const traffic = useLabLink((s) => s.traffic);
  const paused = useLabLink((s) => s.paused);
  const setPaused = useLabLink((s) => s.setPaused);
  const simSpeed = useLabLink((s) => s.simSpeed);
  const setSimSpeed = useLabLink((s) => s.setSimSpeed);

  const scopedLabs = useMemo(() => {
    if (!me || me.role === "super_admin") return labs;
    return labs.filter((lab) => me.labIds.includes(lab.id));
  }, [labs, me]);

  const labScope = useMemo(() => new Set(scopedLabs.map((lab) => lab.id)), [scopedLabs]);
  const live = activeSessions(sessions).filter((s) => me?.role === "super_admin" || labScope.has(s.labId));
  const latest = traffic[traffic.length - 1];
  const avgDown = traffic.length ? traffic.reduce((sum, p) => sum + p.down, 0) / traffic.length : 0;
  const avgUp = traffic.length ? traffic.reduce((sum, p) => sum + p.up, 0) / traffic.length : 0;
  const peakDown = traffic.length ? Math.max(...traffic.map((p) => p.down)) : 0;
  const peakUp = traffic.length ? Math.max(...traffic.map((p) => p.up)) : 0;
  const aps = infra.filter((n) => n.kind === "access_point" && (me?.role === "super_admin" || (n.labId && labScope.has(n.labId))));

  return (
    <div>
      <PageHeader
        kicker="Assurance · live updates"
        title="Live traffic desk"
        text="Full simulated campus bandwidth, clients, sessions, and AP health — updates with the demo ticker. Nothing here reaches physical APs."
        actions={
          <div className="flex flex-wrap gap-2">
            <Pill tone="amber">Simulation only</Pill>
            <Link className="btn-ghost" href="/monitoring">Monitoring</Link>
            <Link className="btn-ghost" href="/">Command</Link>
          </div>
        }
      />

      <Notice tone="info">
        This page refreshes from the in-browser simulator (about every 2s when running). Pause or change speed below without leaving the desk.
      </Notice>

      <div className="mt-4 mb-5 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost" onClick={() => setPaused(!paused)}>
          {paused ? "Resume ticker" : "Pause ticker"}
        </button>
        {[1, 2, 4].map((speed) => (
          <button
            key={speed}
            type="button"
            className={`btn-ghost ${simSpeed === speed ? "border-[var(--leaf)] text-[var(--leaf)]" : ""}`}
            onClick={() => setSimSpeed(speed as 1 | 2 | 4)}
          >
            {speed}x speed
          </button>
        ))}
        <Pill tone={paused ? "amber" : "cyan"}>{paused ? "Paused" : "Live updating"}</Pill>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Down now</p>
          <p className="mt-1 font-display text-3xl text-[var(--leaf)]">{latest ? formatMbps(latest.down) : "—"}</p>
        </Panel>
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Up now</p>
          <p className="mt-1 font-display text-3xl text-[var(--sage)]">{latest ? formatMbps(latest.up) : "—"}</p>
        </Panel>
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Clients</p>
          <p className="mt-1 font-display text-3xl text-ink">{latest?.clients ?? "—"}</p>
        </Panel>
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Peak ↓ / ↑</p>
          <p className="mt-1 font-display text-2xl text-ink">{formatMbps(peakDown)} · {formatMbps(peakUp)}</p>
        </Panel>
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Avg ↓ / ↑</p>
          <p className="mt-1 font-display text-2xl text-ink">{formatMbps(avgDown)} · {formatMbps(avgUp)}</p>
        </Panel>
      </div>

      <Panel className="mb-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-ink">Campus traffic timeline</h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Detailed live chart · last {traffic.length} samples</p>
          </div>
          <Pill>Source simulated</Pill>
        </div>
        <TrafficChart points={traffic} detailed />
      </Panel>

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        {scopedLabs.map((lab) => {
          const status = labStatus(lab.id, infra);
          const labLive = live.filter((s) => s.labId === lab.id);
          const down = labLive.reduce((sum, s) => sum + s.downloadMbps, 0);
          const up = labLive.reduce((sum, s) => sum + s.uploadMbps, 0);
          const labAps = aps.filter((ap) => ap.labId === lab.id);
          return (
            <Panel key={lab.id}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl text-ink">{lab.code}</h2>
                <Pill tone={statusTone(status)}>{status}</Pill>
              </div>
              <p className="mt-1 text-sm text-muted">{lab.name}</p>
              <p className="mt-3 font-mono text-xs text-ink">
                {labLive.length} live sessions · ↓ {formatMbps(down)} · ↑ {formatMbps(up)}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {labAps.map((ap) => (
                  <Pill key={ap.id} tone={statusTone(ap.status)}>{ap.name}: {ap.status}</Pill>
                ))}
              </div>
            </Panel>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel className="overflow-x-auto">
          <h2 className="mb-3 font-display text-xl text-ink">Live sessions</h2>
          {live.length === 0 ? (
            <p className="text-sm text-muted">No active simulated sessions in scope.</p>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="pb-2 pr-2">Device</th>
                  <th className="pb-2 pr-2">Lab</th>
                  <th className="pb-2 pr-2">↓ Mbps</th>
                  <th className="pb-2 pr-2">↑ Mbps</th>
                  <th className="pb-2">Expires</th>
                </tr>
              </thead>
              <tbody>
                {live.map((session) => {
                  const device = devices.find((d) => d.id === session.deviceId);
                  const lab = labs.find((l) => l.id === session.labId);
                  return (
                    <tr key={session.id} className="border-t border-[var(--line)]">
                      <td className="py-2 pr-2 text-ink">{device?.deviceName ?? session.deviceId}</td>
                      <td className="py-2 pr-2 text-muted">{lab?.code ?? "—"}</td>
                      <td className="py-2 pr-2 font-mono text-xs">{session.downloadMbps.toFixed(1)}</td>
                      <td className="py-2 pr-2 font-mono text-xs">{session.uploadMbps.toFixed(1)}</td>
                      <td className="py-2 font-mono text-xs text-muted">{formatWhen(session.expiresAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel className="overflow-x-auto">
          <h2 className="mb-3 font-display text-xl text-ink">Recent traffic samples</h2>
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="pb-2 pr-2">Time</th>
                <th className="pb-2 pr-2">↓</th>
                <th className="pb-2 pr-2">↑</th>
                <th className="pb-2">Clients</th>
              </tr>
            </thead>
            <tbody>
              {[...traffic].slice(-12).reverse().map((point) => (
                <tr key={point.t} className="border-t border-[var(--line)]">
                  <td className="py-2 pr-2 font-mono text-xs text-muted">{formatWhen(new Date(point.t).toISOString())}</td>
                  <td className="py-2 pr-2 font-mono text-xs text-ink">{point.down.toFixed(1)}</td>
                  <td className="py-2 pr-2 font-mono text-xs text-ink">{point.up.toFixed(1)}</td>
                  <td className="py-2 font-mono text-xs text-ink">{point.clients}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}
