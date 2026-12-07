"use client";

import { useMemo, useState } from "react";
import { Empty, Notice, PageHeader, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatWhen } from "@/lib/format";

export function ApprovalsPage() {
  const me = useMe();
  const devices = useLabLink((s) => s.devices);
  const labs = useLabLink((s) => s.labs);
  const policies = useLabLink((s) => s.policies);
  const approveDevice = useLabLink((s) => s.approveDevice);
  const rejectDevice = useLabLink((s) => s.rejectDevice);
  const [hours, setHours] = useState(4);
  const [policyId, setPolicyId] = useState(policies[0]?.id ?? "");
  const [activate, setActivate] = useState(true);
  const [reason, setReason] = useState("Identity or lab assignment could not be verified");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const pending = useMemo(() => {
    return devices.filter((device) => {
      if (device.approval !== "pending") return false;
      if (me?.role === "lab_incharge" && !me.labIds.includes(device.labId)) return false;
      return true;
    });
  }, [devices, me]);

  return (
    <div>
      <PageHeader
        kicker="Access control"
        title="Approval Center"
        text="Approve temporary internet sessions for verified students. MockNetworkProvider simulates the radio change — physical APs stay untouched."
      />

      <Panel className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <label className="label">Access duration (hours)</label>
            <input className="field" type="number" min={1} max={72} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Bandwidth policy</label>
            <select className="field" value={policyId} onChange={(e) => setPolicyId(e.target.value)}>
              {policies.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.downloadMbps}/{p.uploadMbps})</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <input type="checkbox" checked={activate} onChange={(e) => setActivate(e.target.checked)} />
              Activate simulated session now
            </label>
          </div>
          <div>
            <label className="label">Reject reason</label>
            <input className="field" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>
        <p className="mt-3 text-xs text-[var(--amber)]">MAC addresses are device bindings only. University identity remains the credential.</p>
      </Panel>

      {message && <div className="mb-4"><Notice tone="info">{message}</Notice></div>}

      {pending.length === 0 ? (
        <Panel><Empty title="No pending registrations" text="New device requests will land in this queue." /></Panel>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {pending.map((device) => (
            <Panel key={device.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl text-ink">{device.studentName}</h2>
                  <p className="text-sm text-muted">{device.email} · {device.studentId}</p>
                </div>
                <Pill tone="amber">pending</Pill>
              </div>
              <div className="mt-3 space-y-1 font-mono text-xs text-muted">
                <p>{device.deviceName} · {device.deviceType}</p>
                <p className="text-[var(--leaf)]">{device.mac}</p>
                <p>{labs.find((l) => l.id === device.labId)?.name} · submitted {formatWhen(device.registeredAt)}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy === device.id}
                  onClick={async () => {
                    setBusy(device.id);
                    const err = await approveDevice(device.id, hours, policyId, activate);
                    setMessage(err ?? "Simulated approval stored. FreeRADIUS / OpenWrt were not contacted.");
                    setBusy(null);
                  }}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    const err = rejectDevice(device.id, reason);
                    setMessage(err ?? "Registration rejected.");
                  }}
                >
                  Reject
                </button>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
