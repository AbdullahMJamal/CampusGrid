"use client";

import { useMemo, useState } from "react";
import { Modal, Notice, PageHeader, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { labStatus } from "@/lib/metrics";
import type { InfraDevice, Laboratory } from "@/types";

export function LabsPage() {
  const me = useMe();
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const policies = useLabLink((s) => s.policies);
  const devices = useLabLink((s) => s.devices);
  const updateLab = useLabLink((s) => s.updateLab);
  const setInfraStatus = useLabLink((s) => s.setInfraStatus);
  const [edit, setEdit] = useState<Laboratory | null>(null);
  const [form, setForm] = useState({ capacity: 40, vlanId: 210, note: "", defaultPolicyId: "" });
  const [error, setError] = useState<string | null>(null);

  const scoped = useMemo(() => {
    if (!me || me.role === "super_admin") return labs;
    return labs.filter((lab) => me.labIds.includes(lab.id));
  }, [labs, me]);

  return (
    <div>
      <PageHeader
        kicker="Facilities"
        title="Laboratories"
        text="VLAN assignments, capacity, and simulated radio health for each teaching space."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {scoped.map((lab) => {
          const status = labStatus(lab.id, infra);
          const aps = infra.filter((i) => i.kind === "access_point" && i.labId === lab.id);
          const sw = infra.find((i) => i.kind === "switch" && i.labId === lab.id);
          const online = devices.filter((d) => d.labId === lab.id && d.connection === "online").length;
          return (
            <Panel key={lab.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--leaf)]">{lab.code}</p>
                  <h2 className="font-display text-2xl text-ink">{lab.name}</h2>
                  <p className="text-sm text-muted">{lab.building} · Floor {lab.floor}</p>
                </div>
                <Pill tone={statusTone(status)}>{status}</Pill>
              </div>
              <p className="mt-3 text-sm text-[var(--muted)]">{lab.note}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-[11px] text-muted">
                <span>VLAN {lab.vlanId}</span>
                <span>Capacity {lab.capacity}</span>
                <span>Online devices {online}</span>
                <span>Policy {policies.find((p) => p.id === lab.defaultPolicyId)?.name}</span>
              </div>

              <div className="mt-4 space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Infrastructure (simulated)</p>
                {sw && (
                  <InfraRow
                    node={sw}
                    canEdit={me?.role === "super_admin" || me?.role === "lab_incharge"}
                    onStatus={setInfraStatus}
                  />
                )}
                {aps.map((ap) => (
                  <InfraRow
                    key={ap.id}
                    node={ap}
                    canEdit={me?.role === "super_admin" || me?.role === "lab_incharge"}
                    onStatus={setInfraStatus}
                  />
                ))}
              </div>

              {me?.role === "super_admin" && (
                <button
                  type="button"
                  className="btn-ghost mt-4"
                  onClick={() => {
                    setEdit(lab);
                    setForm({
                      capacity: lab.capacity,
                      vlanId: lab.vlanId,
                      note: lab.note,
                      defaultPolicyId: lab.defaultPolicyId,
                    });
                    setError(null);
                  }}
                >
                  Edit laboratory
                </button>
              )}
            </Panel>
          );
        })}
      </div>

      <Modal open={Boolean(edit)} title={`Edit ${edit?.name ?? ""}`} onClose={() => setEdit(null)}>
        <label className="label">Capacity</label>
        <input className="field" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
        <label className="label mt-3">VLAN ID</label>
        <input className="field" type="number" value={form.vlanId} onChange={(e) => setForm({ ...form, vlanId: Number(e.target.value) })} />
        <label className="label mt-3">Default policy</label>
        <select className="field" value={form.defaultPolicyId} onChange={(e) => setForm({ ...form, defaultPolicyId: e.target.value })}>
          {policies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="label mt-3">Note</label>
        <textarea className="field min-h-24" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        {error && <div className="mt-3"><Notice tone="err">{error}</Notice></div>}
        <button
          type="button"
          className="btn-primary mt-4 w-full"
          onClick={() => {
            if (!edit) return;
            const err = updateLab(edit.id, form);
            setError(err);
            if (!err) setEdit(null);
          }}
        >
          Save laboratory
        </button>
      </Modal>
    </div>
  );
}

function InfraRow({
  node,
  canEdit,
  onStatus,
}: {
  node: InfraDevice;
  canEdit: boolean;
  onStatus: (id: string, status: InfraDevice["status"]) => string | null;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2">
      <div>
        <p className="text-sm text-ink">{node.name}</p>
        <p className="font-mono text-[11px] text-muted">{node.ip} · {node.latencyMs} ms</p>
      </div>
      {canEdit ? (
        <select
          className="field w-auto py-1"
          value={node.status}
          onChange={(e) => onStatus(node.id, e.target.value as InfraDevice["status"])}
        >
          <option value="online">online</option>
          <option value="degraded">degraded</option>
          <option value="offline">offline</option>
        </select>
      ) : (
        <Pill tone={statusTone(node.status)}>{node.status}</Pill>
      )}
    </div>
  );
}
