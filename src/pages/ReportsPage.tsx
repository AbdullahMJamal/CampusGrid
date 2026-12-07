"use client";

import { BarChart, TrafficChart } from "@/components/Charts";
import { PageHeader, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { downloadText, formatWhen } from "@/lib/format";
import { labUtilization, summarize } from "@/lib/metrics";

export function ReportsPage() {
  const me = useMe();
  const users = useLabLink((s) => s.users);
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const events = useLabLink((s) => s.events);
  const alerts = useLabLink((s) => s.alerts);
  const audits = useLabLink((s) => s.audits);
  const traffic = useLabLink((s) => s.traffic);
  const uplinkMbps = useLabLink((s) => s.uplinkMbps);

  const labIds = me?.role === "lab_incharge" ? new Set(me.labIds) : undefined;
  const metrics = summarize({
    users,
    labs,
    infra,
    devices,
    sessions,
    events,
    openAlerts: alerts.filter((a) => !a.acknowledged).length,
    uplinkMbps,
    labIds,
  });

  const util = labs
    .filter((lab) => !labIds || labIds.has(lab.id))
    .map((lab) => ({ label: lab.code, value: labUtilization(lab, sessions) }));

  return (
    <div>
      <PageHeader
        kicker="Analytics"
        title="Reports"
        text="Exports and summaries from the demo registry. Charts are labeled simulated."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const csv = ["device,mac,student,lab,approval,connection"]
                  .concat(devices.map((d) => [d.deviceName, d.mac, d.studentName, d.labId, d.approval, d.connection].join(",")))
                  .join("\n");
                downloadText("lablink-report-devices.csv", csv);
              }}
            >
              Export devices
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const csv = ["session,device,lab,status,started,expires,down,up"]
                  .concat(sessions.map((s) => [s.id, s.deviceId, s.labId, s.status, s.startedAt, s.expiresAt, s.downloadMbps, s.uploadMbps].join(",")))
                  .join("\n");
                downloadText("lablink-report-sessions.csv", csv);
              }}
            >
              Export sessions
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const csv = ["event,lab,status,start,end,max"]
                  .concat(events.map((e) => [e.name, e.labId, e.status, e.start, e.end, e.maxParticipants].join(",")))
                  .join("\n");
                downloadText("lablink-report-events.csv", csv);
              }}
            >
              Export events
            </button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Students", metrics.students],
          ["Connected", metrics.connectedDevices],
          ["Pending", metrics.pendingApprovals],
          ["Alerts", metrics.openAlerts],
        ].map(([label, value]) => (
          <Panel key={String(label)}>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</p>
            <p className="mt-2 font-display text-3xl text-ink">{value}</p>
          </Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Traffic trend</h2>
            <Pill tone="amber">simulated</Pill>
          </div>
          <TrafficChart points={traffic} />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Lab utilization</h2>
          <BarChart rows={util} />
        </Panel>
      </div>

      <Panel className="mt-4">
        <h2 className="mb-3 font-display text-xl text-ink">Recent audit activity</h2>
        <div className="space-y-2">
          {audits.slice(0, 12).map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2">
              <p className="text-sm text-ink">{entry.action} · {entry.target}</p>
              <p className="font-mono text-[11px] text-muted">{entry.actor} · {formatWhen(entry.at)}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
