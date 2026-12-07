"use client";

import { useMemo, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";
import { Empty, Modal, Notice, PageHeader, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { downloadText, formatWhen } from "@/lib/format";
import type { Approval, DeviceType } from "@/types";

export function DevicesPage() {
  const me = useMe();
  const router = useRouter();
  const params = useSearchParams();
  const devices = useLabLink((s) => s.devices);
  const labs = useLabLink((s) => s.labs);
  const users = useLabLink((s) => s.users);
  const policies = useLabLink((s) => s.policies);
  const registerDevice = useLabLink((s) => s.registerDevice);
  const approveDevice = useLabLink((s) => s.approveDevice);
  const rejectDevice = useLabLink((s) => s.rejectDevice);
  const revokeAccess = useLabLink((s) => s.revokeAccess);

  const [query, setQuery] = useState(params.get("q") ?? "");
  const [approval, setApproval] = useState<Approval | "all">("all");
  const [labFilter, setLabFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ownerId: "", deviceName: "", deviceType: "laptop" as DeviceType, mac: "", labId: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const students = users.filter((u) => u.role === "student" && u.active);
  const scopedLabs = me?.role === "lab_incharge" ? labs.filter((l) => me.labIds.includes(l.id)) : labs;

  const rows = useMemo(() => {
    return devices.filter((device) => {
      if (me?.role === "student" && device.ownerId !== me.id) return false;
      if (me?.role === "lab_incharge" && !me.labIds.includes(device.labId)) return false;
      if (approval !== "all" && device.approval !== approval) return false;
      if (labFilter !== "all" && device.labId !== labFilter) return false;
      const hay = `${device.studentName} ${device.studentId} ${device.email} ${device.deviceName} ${device.mac}`.toLowerCase();
      return hay.includes(query.trim().toLowerCase());
    });
  }, [devices, me, approval, labFilter, query]);

  return (
    <div>
      <PageHeader
        kicker="Identity-bound inventory"
        title="Device Registry"
        text="MAC addresses bind hardware after university identity is verified. They are not credentials by themselves."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const csv = ["student,student_id,email,device,type,mac,lab,approval,connection,registered"]
                  .concat(rows.map((d) => [
                    d.studentName, d.studentId, d.email, d.deviceName, d.deviceType, d.mac,
                    labs.find((l) => l.id === d.labId)?.code ?? d.labId, d.approval, d.connection, d.registeredAt,
                  ].map((v) => `"${v}"`).join(",")))
                  .join("\n");
                downloadText("lablink-devices.csv", csv);
              }}
            >
              Export CSV
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setOpen(true);
                setError(null);
                setForm({
                  ownerId: me?.role === "student" ? me.id : students[0]?.id ?? "",
                  deviceName: "",
                  deviceType: "laptop",
                  mac: "",
                  labId: scopedLabs[0]?.id ?? "",
                });
              }}
            >
              Register device
            </button>
          </div>
        }
      />

      <Panel className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <label className="label">Search</label>
            <input
              className="field"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                router.replace(e.target.value ? `/devices?q=${encodeURIComponent(e.target.value)}` : "/devices");
              }}
              placeholder="Name, MAC, email…"
            />
          </div>
          <div>
            <label className="label">Approval</label>
            <select className="field" value={approval} onChange={(e) => setApproval(e.target.value as Approval | "all")}>
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>
          <div>
            <label className="label">Laboratory</label>
            <select className="field" value={labFilter} onChange={(e) => setLabFilter(e.target.value)}>
              <option value="all">All labs</option>
              {scopedLabs.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <Pill tone="amber">{rows.length} records · simulated</Pill>
          </div>
        </div>
      </Panel>

      <Panel className="overflow-x-auto">
        {rows.length === 0 ? (
          <Empty title="No devices match" text="Adjust filters or register a device." />
        ) : (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="pb-3 pr-3">Student</th>
                <th className="pb-3 pr-3">Device</th>
                <th className="pb-3 pr-3">MAC</th>
                <th className="pb-3 pr-3">Lab</th>
                <th className="pb-3 pr-3">Status</th>
                <th className="pb-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((device) => (
                <tr key={device.id} className="border-t border-[var(--line)]">
                  <td className="py-3 pr-3">
                    <p className="text-ink">{device.studentName}</p>
                    <p className="font-mono text-[11px] text-muted">{device.studentId}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="text-ink">{device.deviceName}</p>
                    <p className="text-xs text-muted">{device.deviceType} · {formatWhen(device.registeredAt)}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs text-[var(--leaf)]">{device.mac}</td>
                  <td className="py-3 pr-3 text-[var(--muted)]">{labs.find((l) => l.id === device.labId)?.code}</td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap gap-1">
                      <Pill tone={statusTone(device.approval)}>{device.approval}</Pill>
                      <Pill tone={statusTone(device.connection)}>{device.connection}</Pill>
                    </div>
                  </td>
                  <td className="py-3">
                    {me?.role !== "student" && (
                      <div className="flex flex-wrap gap-1">
                        {device.approval === "pending" && (
                          <button
                            type="button"
                            className="btn-primary px-2 py-1 text-xs"
                            disabled={busy === device.id}
                            onClick={async () => {
                              setBusy(device.id);
                              const policy = policies.find((p) => p.id === labs.find((l) => l.id === device.labId)?.defaultPolicyId) ?? policies[0];
                              await approveDevice(device.id, 4, policy.id, true);
                              setBusy(null);
                            }}
                          >
                            Approve
                          </button>
                        )}
                        {device.approval === "pending" && (
                          <button
                            type="button"
                            className="btn-danger px-2 py-1 text-xs"
                            onClick={() => rejectDevice(device.id, "Incomplete university identity match")}
                          >
                            Reject
                          </button>
                        )}
                        {(device.approval === "approved" || device.connection === "online") && (
                          <button
                            type="button"
                            className="btn-ghost px-2 py-1 text-xs"
                            disabled={busy === device.id}
                            onClick={async () => {
                              setBusy(device.id);
                              await revokeAccess(device.id);
                              setBusy(null);
                            }}
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Modal open={open} title="Register device" onClose={() => setOpen(false)}>
        <Notice tone="info">University identity is primary. The MAC only binds this hardware after an incharge approves access.</Notice>
        {me?.role !== "student" && (
          <>
            <label className="label mt-4">Student</label>
            <select className="field" value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.studentId}</option>)}
            </select>
          </>
        )}
        <label className="label mt-3">Device name</label>
        <input className="field" value={form.deviceName} onChange={(e) => setForm({ ...form, deviceName: e.target.value })} />
        <label className="label mt-3">Type</label>
        <select className="field" value={form.deviceType} onChange={(e) => setForm({ ...form, deviceType: e.target.value as DeviceType })}>
          <option value="laptop">Laptop</option>
          <option value="phone">Phone</option>
          <option value="tablet">Tablet</option>
        </select>
        <label className="label mt-3">MAC address</label>
        <input className="field" value={form.mac} onChange={(e) => setForm({ ...form, mac: e.target.value })} placeholder="AA:BB:CC:DD:EE:FF" />
        <label className="label mt-3">Laboratory</label>
        <select className="field" value={form.labId} onChange={(e) => setForm({ ...form, labId: e.target.value })}>
          {scopedLabs.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
        </select>
        {error && <div className="mt-3"><Notice tone="err">{error}</Notice></div>}
        <button
          type="button"
          className="btn-primary mt-4 w-full"
          onClick={() => {
            const err = registerDevice(form);
            setError(err);
            if (!err) setOpen(false);
          }}
        >
          Submit registration
        </button>
      </Modal>
    </div>
  );
}
