"use client";

import { useMemo, useState } from "react";
import { TrafficChart } from "@/components/Charts";
import { Empty, Notice, PageHeader, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatMbps } from "@/lib/format";
import { activeSessions, labStatus } from "@/lib/metrics";
import { monitorAdapters, type MonitorSample } from "@/lib/provider";

export function MonitoringPage() {
  const me = useMe();
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const sessions = useLabLink((s) => s.sessions);
  const traffic = useLabLink((s) => s.traffic);
  const [samples, setSamples] = useState<Record<string, MonitorSample>>({});
  const [probe, setProbe] = useState("mock-icmp");

  const scopedLabs = useMemo(() => {
    if (!me || me.role === "super_admin") return labs;
    return labs.filter((lab) => me.labIds.includes(lab.id));
  }, [labs, me]);

  const adapter = monitorAdapters.find((a) => a.id === probe) ?? monitorAdapters[0];

  return (
    <div>
      <PageHeader
        kicker="Assurance"
        title="Network Monitoring"
        text="Bandwidth, latency, and AP health from the demo monitor. SNMP and ICMP live adapters remain unconfigured."
        actions={<Pill tone="amber">Simulated telemetry</Pill>}
      />

      <Panel className="mb-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl text-ink">Campus traffic</h2>
          <select className="field w-auto" value={probe} onChange={(e) => setProbe(e.target.value)}>
            {monitorAdapters.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </div>
        <TrafficChart points={traffic} />
        <p className="mt-2 text-xs text-muted">Selecting ICMP/SNMP without a probe host returns an unconfigured result on purpose.</p>
      </Panel>

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        {scopedLabs.map((lab) => {
          const status = labStatus(lab.id, infra);
          const live = activeSessions(sessions).filter((s) => s.labId === lab.id);
          const down = live.reduce((sum, s) => sum + s.downloadMbps, 0);
          const up = live.reduce((sum, s) => sum + s.uploadMbps, 0);
          return (
            <Panel key={lab.id}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-ink">{lab.name}</h2>
                <Pill tone={statusTone(status)}>{status}</Pill>
              </div>
              <p className="mt-3 font-mono text-xs text-muted">
                {live.length} sessions · ↓ {formatMbps(down)} · ↑ {formatMbps(up)}
              </p>
              <p className="mt-2 text-xs text-[var(--amber)]">Lab panel uses simulated session counters.</p>
            </Panel>
          );
        })}
      </div>

      <Panel className="overflow-x-auto">
        <h2 className="mb-3 font-display text-xl text-ink">Infrastructure probes</h2>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="pb-2 pr-2">Node</th>
              <th className="pb-2 pr-2">Kind</th>
              <th className="pb-2 pr-2">Status</th>
              <th className="pb-2 pr-2">Latency</th>
              <th className="pb-2 pr-2">Loss</th>
              <th className="pb-2 pr-2">Uptime</th>
              <th className="pb-2">Probe</th>
            </tr>
          </thead>
          <tbody>
            {infra.map((node) => (
              <tr key={node.id} className="border-t border-[var(--line)]">
                <td className="py-2 pr-2 text-ink">{node.name}</td>
                <td className="py-2 pr-2 text-muted">{node.kind.replace("_", " ")}</td>
                <td className="py-2 pr-2"><Pill tone={statusTone(node.status)}>{node.status}</Pill></td>
                <td className="py-2 pr-2 font-mono text-xs">{node.latencyMs} ms</td>
                <td className="py-2 pr-2 font-mono text-xs">{node.packetLossPct}%</td>
                <td className="py-2 pr-2 font-mono text-xs">{node.uptimePct}%</td>
                <td className="py-2">
                  <button
                    type="button"
                    className="btn-ghost px-2 py-1 text-xs"
                    onClick={async () => {
                      const sample = await adapter.read(node);
                      setSamples((prev) => ({ ...prev, [node.id]: sample }));
                    }}
                  >
                    Run {adapter.label}
                  </button>
                  {samples[node.id] && (
                    <p className="mt-1 max-w-xs text-[11px] text-muted">{samples[node.id].detail}</p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!infra.length && <Empty title="No infrastructure" text="Reseed the demo campus from Settings." />}
      </Panel>

      <div className="mt-4">
        <Notice tone="info">Demo mode never sends ICMP or SNMP packets from the browser. Live adapters refuse until a campus probe is configured.</Notice>
      </div>
    </div>
  );
}
