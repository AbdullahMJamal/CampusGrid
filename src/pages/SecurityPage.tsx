"use client";

import { useMemo, useState } from "react";
import { Empty, PageHeader, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatWhen } from "@/lib/format";
import { activeSessions } from "@/lib/metrics";
import type { AlertSeverity } from "@/types";

export function SecurityPage() {
  const me = useMe();
  const alerts = useLabLink((s) => s.alerts);
  const audits = useLabLink((s) => s.audits);
  const provisions = useLabLink((s) => s.provisions);
  const sessions = useLabLink((s) => s.sessions);
  const devices = useLabLink((s) => s.devices);
  const ackAlert = useLabLink((s) => s.ackAlert);
  const revokeSession = useLabLink((s) => s.revokeSession);
  const [severity, setSeverity] = useState<AlertSeverity | "all">("all");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(
    () => alerts.filter((a) => severity === "all" || a.severity === severity),
    [alerts, severity],
  );

  const live = activeSessions(sessions).filter((s) => me?.role === "super_admin" || me?.labIds.includes(s.labId));

  return (
    <div>
      <PageHeader
        kicker="Defensive monitoring"
        title="Security Center"
        text="Unauthorized device alerts, audit trails, and simulated provisioning logs. No offensive tooling is included."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", "info", "warning", "critical"] as const).map((level) => (
          <button key={level} type="button" className={severity === level ? "btn-primary" : "btn-ghost"} onClick={() => setSeverity(level)}>
            {level}
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Alerts</h2>
          {filtered.length === 0 ? (
            <Empty title="No alerts in this filter" text="The simulator raises alerts when infrastructure or sessions change." />
          ) : filtered.map((alert) => (
            <button
              key={alert.id}
              type="button"
              className="mb-2 block w-full rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] p-3 text-left"
              onClick={() => ackAlert(alert.id)}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-ink">{alert.title}</p>
                <Pill tone={alert.severity === "critical" ? "rose" : alert.severity === "warning" ? "amber" : "cyan"}>
                  {alert.severity}
                </Pill>
              </div>
              <p className="mt-1 text-xs text-muted">{alert.detail}</p>
              <p className="mt-1 font-mono text-[10px] text-muted">
                {formatWhen(alert.createdAt)} · {alert.acknowledged ? "acked" : "open"} · simulated
              </p>
            </button>
          ))}
        </Panel>

        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Active sessions · revoke</h2>
          {live.length === 0 ? (
            <Empty title="No sessions to revoke" text="Approvals create simulated sessions you can terminate here." />
          ) : live.map((session) => {
            const device = devices.find((d) => d.id === session.deviceId);
            return (
              <div key={session.id} className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2">
                <div>
                  <p className="text-sm text-ink">{device?.deviceName ?? session.deviceId}</p>
                  <p className="font-mono text-[11px] text-muted">{device?.mac}</p>
                </div>
                <button
                  type="button"
                  className="btn-danger px-2 py-1 text-xs"
                  disabled={busy === session.id}
                  onClick={async () => {
                    setBusy(session.id);
                    await revokeSession(session.id);
                    setBusy(null);
                  }}
                >
                  Revoke
                </button>
              </div>
            );
          })}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Administrator audit log</h2>
          <div className="max-h-80 space-y-2 overflow-auto">
            {audits.slice(0, 40).map((entry) => (
              <div key={entry.id} className="rounded-xl border border-[var(--line)] px-3 py-2">
                <p className="text-sm text-ink">{entry.action}</p>
                <p className="font-mono text-[11px] text-muted">{entry.actor} · {entry.target} · {formatWhen(entry.at)}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Provisioning log</h2>
          <p className="mb-3 text-xs text-[var(--amber)]">Every MockNetworkProvider call sets physicalChange=false.</p>
          {provisions.length === 0 ? (
            <Empty title="No provider calls yet" text="Approve or revoke a device to populate this log." />
          ) : (
            <div className="max-h-80 space-y-2 overflow-auto">
              {provisions.slice(0, 40).map((entry) => (
                <div key={entry.id} className="rounded-xl border border-[var(--line)] px-3 py-2">
                  <div className="flex gap-2">
                    <Pill>{entry.operation}</Pill>
                    <Pill tone={entry.provider === "mock" ? "cyan" : "rose"}>{entry.provider}</Pill>
                    <Pill tone="slate">no physical change</Pill>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">{entry.detail}</p>
                  <p className="mt-1 font-mono text-[10px] text-muted">{formatWhen(entry.at)} · {entry.deviceMac ?? "—"}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
