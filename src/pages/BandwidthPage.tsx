"use client";

import { useState } from "react";
import { Empty, Modal, Notice, PageHeader, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatMbps, uid } from "@/lib/format";
import { activeSessions } from "@/lib/metrics";
import type { BandwidthPolicy } from "@/types";

export function BandwidthPage() {
  const me = useMe();
  const policies = useLabLink((s) => s.policies);
  const labs = useLabLink((s) => s.labs);
  const sessions = useLabLink((s) => s.sessions);
  const savePolicy = useLabLink((s) => s.savePolicy);
  const applyPolicyToLab = useLabLink((s) => s.applyPolicyToLab);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<BandwidthPolicy>({
    id: "",
    name: "",
    downloadMbps: 10,
    uploadMbps: 4,
    description: "",
    guestVlan: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [labPolicy, setLabPolicy] = useState<Record<string, string>>({});
  const live = activeSessions(sessions);

  return (
    <div>
      <PageHeader
        kicker="Traffic shaping"
        title="Bandwidth Management"
        text="Policies cap simulated session rates. Applying a policy updates the demo registry only."
        actions={
          me?.role === "super_admin" ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setForm({ id: "", name: "", downloadMbps: 10, uploadMbps: 4, description: "", guestVlan: false });
                setError(null);
                setOpen(true);
              }}
            >
              New policy
            </button>
          ) : undefined
        }
      />

      {message && <div className="mb-4"><Notice tone="info">{message}</Notice></div>}

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        {policies.map((policy) => (
          <Panel key={policy.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl text-ink">{policy.name}</h2>
                <p className="text-sm text-muted">{policy.description}</p>
              </div>
              {policy.guestVlan && <Pill tone="violet">guest VLAN</Pill>}
            </div>
            <p className="mt-3 font-mono text-sm text-[var(--leaf)]">
              ↓ {policy.downloadMbps} Mbps · ↑ {policy.uploadMbps} Mbps
            </p>
            {me?.role === "super_admin" && (
              <button
                type="button"
                className="btn-ghost mt-3"
                onClick={() => {
                  setForm(policy);
                  setError(null);
                  setOpen(true);
                }}
              >
                Edit
              </button>
            )}
          </Panel>
        ))}
      </div>

      <Panel className="mb-4">
        <h2 className="mb-3 font-display text-xl text-ink">Apply policy to laboratory</h2>
        <div className="space-y-3">
          {labs
            .filter((lab) => me?.role === "super_admin" || me?.labIds.includes(lab.id))
            .map((lab) => (
              <div key={lab.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-2">
                <div className="min-w-40 flex-1">
                  <p className="text-sm text-ink">{lab.name}</p>
                  <p className="font-mono text-[11px] text-muted">Default {policies.find((p) => p.id === lab.defaultPolicyId)?.name}</p>
                </div>
                <select
                  className="field w-auto"
                  value={labPolicy[lab.id] ?? lab.defaultPolicyId}
                  onChange={(e) => setLabPolicy({ ...labPolicy, [lab.id]: e.target.value })}
                >
                  {policies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={async () => {
                    const err = await applyPolicyToLab(lab.id, labPolicy[lab.id] ?? lab.defaultPolicyId);
                    setMessage(err ?? `Simulated policy applied to ${lab.name}.`);
                  }}
                >
                  Apply
                </button>
              </div>
            ))}
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-3 font-display text-xl text-ink">Active session rates</h2>
        {live.length === 0 ? (
          <Empty title="No active sessions" text="Approve a device to see simulated throughput." />
        ) : (
          live.map((session) => (
            <div key={session.id} className="mb-2 flex items-center justify-between rounded-xl border border-[var(--line)] px-3 py-2">
              <div>
                <p className="text-sm text-ink">{session.deviceId}</p>
                <p className="font-mono text-[11px] text-muted">{policies.find((p) => p.id === session.policyId)?.name}</p>
              </div>
              <p className="font-mono text-xs text-[var(--leaf)]">↓ {formatMbps(session.downloadMbps)} · ↑ {formatMbps(session.uploadMbps)}</p>
            </div>
          ))
        )}
      </Panel>

      <Modal open={open} title={form.id ? "Edit policy" : "Create policy"} onClose={() => setOpen(false)}>
        <label className="label">Name</label>
        <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label className="label mt-3">Description</label>
        <textarea className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="label">Download Mbps</label>
            <input className="field" type="number" value={form.downloadMbps} onChange={(e) => setForm({ ...form, downloadMbps: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Upload Mbps</label>
            <input className="field" type="number" value={form.uploadMbps} onChange={(e) => setForm({ ...form, uploadMbps: Number(e.target.value) })} />
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-[var(--muted)]">
          <input type="checkbox" checked={form.guestVlan} onChange={(e) => setForm({ ...form, guestVlan: e.target.checked })} />
          Guest VLAN isolation profile
        </label>
        {error && <div className="mt-3"><Notice tone="err">{error}</Notice></div>}
        <button
          type="button"
          className="btn-primary mt-4 w-full"
          onClick={() => {
            const err = savePolicy(form.id ? form : { ...form, id: uid("pol") });
            setError(err);
            if (!err) setOpen(false);
          }}
        >
          Save policy
        </button>
      </Modal>
    </div>
  );
}
