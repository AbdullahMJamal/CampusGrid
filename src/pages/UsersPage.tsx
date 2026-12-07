"use client";

import { useMemo, useState } from "react";
import { Empty, Modal, Notice, PageHeader, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatWhen, roleLabel } from "@/lib/format";
import type { Role } from "@/types";

export function UsersPage() {
  const me = useMe();
  const users = useLabLink((s) => s.users);
  const labs = useLabLink((s) => s.labs);
  const createStaff = useLabLink((s) => s.createStaff);
  const setUserActive = useLabLink((s) => s.setUserActive);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "lab_incharge" as Role,
    labIds: [] as string[],
  });

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (!q) return true;
      return `${user.name} ${user.email} ${user.role} ${user.studentId ?? ""}`.toLowerCase().includes(q);
    });
  }, [users, query]);

  return (
    <div>
      <PageHeader
        kicker="Directory"
        title="People"
        text="Manage staff accounts and review student identities. Passwords here are demo credentials only."
        actions={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setForm({ name: "", email: "", password: "", role: "lab_incharge", labIds: [labs[0]?.id].filter(Boolean) as string[] });
              setError(null);
              setOpen(true);
            }}
          >
            Add staff
          </button>
        }
      />

      <Panel className="mb-4">
        <label className="label">Search</label>
        <input className="field max-w-md" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email, role…" />
      </Panel>

      <Panel className="overflow-x-auto">
        {rows.length === 0 ? (
          <Empty title="No people match" text="Try another search." />
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="pb-2 pr-2">Person</th>
                <th className="pb-2 pr-2">Role</th>
                <th className="pb-2 pr-2">Labs</th>
                <th className="pb-2 pr-2">Created</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((user) => (
                <tr key={user.id} className="border-t border-[var(--line)]">
                  <td className="py-3 pr-2">
                    <p className="text-ink">{user.name}</p>
                    <p className="font-mono text-[11px] text-muted">{user.email}{user.studentId ? ` · ${user.studentId}` : ""}</p>
                  </td>
                  <td className="py-3 pr-2"><Pill>{roleLabel(user.role)}</Pill></td>
                  <td className="py-3 pr-2 text-xs text-muted">
                    {user.role === "student" ? "—" : user.labIds.map((id) => labs.find((l) => l.id === id)?.code ?? id).join(", ")}
                  </td>
                  <td className="py-3 pr-2 font-mono text-[11px] text-muted">{formatWhen(user.createdAt)}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <Pill tone={user.active ? "cyan" : "rose"}>{user.active ? "active" : "disabled"}</Pill>
                      {me?.id !== user.id && (
                        <button
                          type="button"
                          className="btn-ghost px-2 py-1 text-xs"
                          onClick={() => setUserActive(user.id, !user.active)}
                        >
                          {user.active ? "Disable" : "Enable"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Modal open={open} title="Add staff account" onClose={() => setOpen(false)}>
        <label className="label">Name</label>
        <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label className="label mt-3">Email</label>
        <input className="field" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label className="label mt-3">Temporary password</label>
        <input className="field" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <label className="label mt-3">Role</label>
        <select
          className="field"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as Role, labIds: e.target.value === "super_admin" ? labs.map((l) => l.id) : form.labIds })}
        >
          <option value="lab_incharge">Lab incharge</option>
          <option value="super_admin">Super admin</option>
        </select>
        {form.role === "lab_incharge" && (
          <>
            <label className="label mt-3">Assigned laboratories</label>
            <div className="space-y-2">
              {labs.map((lab) => (
                <label key={lab.id} className="flex items-center gap-2 text-sm text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={form.labIds.includes(lab.id)}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        labIds: e.target.checked
                          ? [...form.labIds, lab.id]
                          : form.labIds.filter((id) => id !== lab.id),
                      });
                    }}
                  />
                  {lab.name}
                </label>
              ))}
            </div>
          </>
        )}
        {error && <div className="mt-3"><Notice tone="err">{error}</Notice></div>}
        <button
          type="button"
          className="btn-primary mt-4 w-full"
          onClick={() => {
            const err = createStaff(form);
            setError(err);
            if (!err) setOpen(false);
          }}
        >
          Create account
        </button>
      </Modal>
    </div>
  );
}
