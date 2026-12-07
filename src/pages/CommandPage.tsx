"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { SimulationPanel } from "@/components/SimulationPanel";
import { BarChart, ColumnBarChart, PieChart, RadialSessionChart, TrafficChart } from "@/components/Charts";
import { Empty, Notice, PageHeader, Panel, Pill, SceneBoundary, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatMbps, formatWhen, roleLabel } from "@/lib/format";
import { activeSessions, labUtilization, summarize } from "@/lib/metrics";
import type { Role, User } from "@/types";

const CampusScene = dynamic(
  () => import("@/components/scenes/CampusScene").then((m) => m.CampusScene),
  { ssr: false, loading: () => <div className="grid h-full min-h-[280px] place-items-center text-sm text-muted">Loading campus…</div> },
);

export function CommandPage() {
  const me = useMe();
  if (!me) return null;
  if (me.role === "student") return <StudentDashboard me={me} />;
  if (me.role === "lab_incharge") return <InchargeDashboard me={me} />;
  return <AdminDashboard me={me} />;
}

function MetricGrid({ cards }: { cards: { label: string; value: string | number }[] }) {
  return (
    <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((card, index) => (
        <motion.div
          key={card.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.03 }}
          className="glass rounded-2xl p-4"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{card.label}</p>
          <p className="mt-2 font-display text-3xl text-[var(--leaf)]">{card.value}</p>
        </motion.div>
      ))}
    </div>
  );
}

function HierarchyStrip({
  role,
  title,
  subtitle,
  layers,
}: {
  role: Role;
  title: string;
  subtitle: string;
  layers: { label: string; detail: string; tone?: "cyan" | "amber" | "slate" | "rose" }[];
}) {
  return (
    <Panel className="mb-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--leaf)]">Role hierarchy</p>
          <h2 className="font-display text-xl text-ink">{title}</h2>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <Pill tone={role === "super_admin" ? "amber" : role === "lab_incharge" ? "cyan" : "slate"}>{roleLabel(role)}</Pill>
      </div>
      <div className="mt-4 flex flex-col gap-2 md:flex-row md:items-stretch">
        {layers.map((layer, index) => (
          <div key={layer.label} className="flex flex-1 items-stretch gap-2">
            <div className="flex-1 rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] px-3 py-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{layer.label}</p>
              <p className="mt-1 text-sm text-ink">{layer.detail}</p>
            </div>
            {index < layers.length - 1 && (
              <div className="hidden items-center font-mono text-[var(--sage)] md:flex" aria-hidden>→</div>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

function AdminDashboard({ me }: { me: User }) {
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const events = useLabLink((s) => s.events);
  const alerts = useLabLink((s) => s.alerts);
  const traffic = useLabLink((s) => s.traffic);
  const policies = useLabLink((s) => s.policies);
  const uplinkMbps = useLabLink((s) => s.uplinkMbps);
  const users = useLabLink((s) => s.users);
  const focusLabId = useLabLink((s) => s.focusLabId);
  const setFocusLab = useLabLink((s) => s.setFocusLab);
  const approveDevice = useLabLink((s) => s.approveDevice);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const metrics = summarize({
    users, labs, infra, devices, sessions, events,
    openAlerts: alerts.filter((a) => !a.acknowledged).length,
    uplinkMbps,
  });
  const live = activeSessions(sessions);
  const pending = devices.filter((d) => d.approval === "pending").slice(0, 5);
  const incharges = users.filter((u) => u.role === "lab_incharge" && u.active);
  const students = users.filter((u) => u.role === "student" && u.active);
  const utilRows = labs.map((lab) => ({ label: lab.code, value: labUtilization(lab, sessions), color: "#2d6a4f" }));
  const approvalSlices = [
    { label: "Approved", value: devices.filter((d) => d.approval === "approved").length, color: "#2d6a4f" },
    { label: "Pending", value: devices.filter((d) => d.approval === "pending").length, color: "#c9852d" },
    { label: "Rejected", value: devices.filter((d) => d.approval === "rejected").length, color: "#c44b5a" },
  ];
  const apSlices = [
    { label: "Online", value: infra.filter((n) => n.kind === "access_point" && n.status === "online").length, color: "#2d6a4f" },
    { label: "Degraded", value: infra.filter((n) => n.kind === "access_point" && n.status === "degraded").length, color: "#c9852d" },
    { label: "Offline", value: infra.filter((n) => n.kind === "access_point" && n.status === "offline").length, color: "#c44b5a" },
  ];
  const sessionBars = labs.map((lab, index) => ({
    label: lab.code,
    value: live.filter((s) => s.labId === lab.id).length,
    color: ["#2d6a4f", "#3d7a5c", "#7fb090"][index % 3],
  }));

  return (
    <div>
      <PageHeader
        kicker="Campus · super admin"
        title="Command Center"
        text="Full-campus view: people hierarchy, laboratory facilities, and working simulation controls. Nothing here reaches physical APs."
        actions={<Pill tone="amber">Campus-wide authority</Pill>}
      />

      <HierarchyStrip
        role="super_admin"
        title="You sit at the top of CampusGrid"
        subtitle="Super admin → lab incharges (assigned labs) → students (own devices only)."
        layers={[
          { label: "Super admin", detail: `${me.name} · campus policies & simulation` },
          { label: "Lab incharges", detail: `${incharges.length} active · scoped to assigned labs` },
          { label: "Students", detail: `${students.length} active · device & session self-service` },
        ]}
      />

      <MetricGrid
        cards={[
          { label: "Students", value: metrics.students },
          { label: "Incharges", value: incharges.length },
          { label: "Connected", value: metrics.connectedDevices },
          { label: "Active labs", value: metrics.activeLabs },
          { label: "APs online", value: metrics.onlineAccessPoints },
          { label: "Uptime", value: `${metrics.uptimePct.toFixed(1)}%` },
          { label: "Utilization", value: `${metrics.utilizationPct.toFixed(0)}%` },
          { label: "Pending", value: metrics.pendingApprovals },
          { label: "Live events", value: metrics.activeEvents },
          { label: "Alerts", value: metrics.openAlerts },
        ]}
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Device approvals</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D pie · simulated registry</p>
          <PieChart slices={approvalSlices} />
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Lab utilization</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D bars · % of capacity in use</p>
          {utilRows.length ? <ColumnBarChart rows={utilRows} /> : <Empty title="No labs" text="Seed the campus to see utilization." />}
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Access point health</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D pie · campus APs</p>
          <PieChart slices={apSlices} />
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Live sessions by lab</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D radial · active now</p>
          {sessionBars.length ? <RadialSessionChart rows={sessionBars} /> : <Empty title="No labs" text="Seed the campus to see sessions." />}
        </Panel>
      </div>

      <div className="mb-5">
        <SimulationPanel />
      </div>

      {msg && <div className="mb-4"><Notice tone="info">{msg}</Notice></div>}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl text-ink">Simulated traffic</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Pill>Down {formatMbps(metrics.downlinkMbps)} · Up {formatMbps(metrics.uplinkUsedMbps)}</Pill>
              <Link className="text-sm font-medium text-[var(--leaf)]" href="/live">Open live desk →</Link>
            </div>
          </div>
          <TrafficChart points={traffic} detailed />
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Leaf download · sage upload · amber clients · source simulated</p>
        </Panel>
        <Panel className="viewport-frame min-h-[280px] overflow-hidden p-0">
          <div className="absolute left-3 top-3 z-10"><Pill>3D campus preview</Pill></div>
          <div className="h-[280px]">
            <SceneBoundary>
              <CampusScene
                labs={labs}
                infra={infra}
                devices={devices}
                focusId={focusLabId}
                interior={false}
                selectedDeviceId={null}
                onSelectLab={setFocusLab}
                onSelectDevice={() => undefined}
                compact
              />
            </SceneBoundary>
          </div>
          <div className="border-t border-[var(--line)] p-3">
            <Link className="text-sm text-[var(--leaf)]" href="/campus">Open Smart Campus →</Link>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Lab utilization</h2>
          {utilRows.length ? <BarChart rows={utilRows} /> : <Empty title="No labs" text="Seed the campus to see utilization." />}
        </Panel>
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Pending approvals</h2>
            <Link className="text-xs text-[var(--leaf)]" href="/approvals">Queue</Link>
          </div>
          <ApprovalList
            pending={pending}
            labs={labs}
            policies={policies}
            busy={busy}
            onApprove={async (deviceId, hours, policyId) => {
              setBusy(deviceId);
              const err = await approveDevice(deviceId, hours, policyId, true);
              setMsg(err ?? "Simulated approval recorded. No access point was configured.");
              setBusy(null);
            }}
          />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">People by role</h2>
          <div className="space-y-2">
            <Link href="/users" className="block rounded-xl border border-[var(--line)] px-3 py-2 hover:border-[rgba(45,90,67,0.3)]">
              <p className="text-sm text-ink">Manage staff & students</p>
              <p className="font-mono text-[11px] text-muted">{students.length} students · {incharges.length} incharges</p>
            </Link>
            {incharges.slice(0, 4).map((user) => (
              <div key={user.id} className="rounded-xl border border-[var(--line)] px-3 py-2">
                <p className="text-sm text-ink">{user.name}</p>
                <p className="font-mono text-[11px] text-muted">
                  Labs: {user.labIds.map((id) => labs.find((l) => l.id === id)?.code ?? id).join(", ") || "—"}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <StaffLower
        live={live}
        devices={devices}
        events={events.filter((e) => e.status === "live")}
        labs={labs}
        alerts={alerts}
      />
    </div>
  );
}

function InchargeDashboard({ me }: { me: User }) {
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const events = useLabLink((s) => s.events);
  const alerts = useLabLink((s) => s.alerts);
  const traffic = useLabLink((s) => s.traffic);
  const policies = useLabLink((s) => s.policies);
  const uplinkMbps = useLabLink((s) => s.uplinkMbps);
  const users = useLabLink((s) => s.users);
  const focusLabId = useLabLink((s) => s.focusLabId);
  const setFocusLab = useLabLink((s) => s.setFocusLab);
  const approveDevice = useLabLink((s) => s.approveDevice);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const labScope = useMemo(() => new Set(me.labIds), [me.labIds]);
  const scopedLabs = labs.filter((lab) => labScope.has(lab.id));
  const metrics = summarize({
    users, labs, infra, devices, sessions, events,
    openAlerts: alerts.filter((a) => !a.acknowledged && (!a.labId || labScope.has(a.labId))).length,
    uplinkMbps,
    labIds: labScope,
  });
  const live = activeSessions(sessions).filter((s) => labScope.has(s.labId));
  const pending = devices.filter((d) => d.approval === "pending" && labScope.has(d.labId)).slice(0, 5);
  const labStudents = users.filter((u) => u.role === "student" && u.active && devices.some((d) => d.ownerId === u.id && labScope.has(d.labId)));
  const utilRows = scopedLabs.map((lab) => ({ label: lab.code, value: labUtilization(lab, sessions), color: "#2d6a4f" }));
  const scopedDevices = devices.filter((d) => labScope.has(d.labId));
  const approvalSlices = [
    { label: "Approved", value: scopedDevices.filter((d) => d.approval === "approved").length, color: "#2d6a4f" },
    { label: "Pending", value: scopedDevices.filter((d) => d.approval === "pending").length, color: "#c9852d" },
    { label: "Rejected", value: scopedDevices.filter((d) => d.approval === "rejected").length, color: "#c44b5a" },
  ];
  const sessionBars = scopedLabs.map((lab, index) => ({
    label: lab.code,
    value: live.filter((s) => s.labId === lab.id).length,
    color: ["#2d6a4f", "#3d7a5c", "#7fb090"][index % 3],
  }));

  return (
    <div>
      <PageHeader
        kicker="Assigned laboratories · lab incharge"
        title="Lab operations desk"
        text="Your facilities only: approvals, events, and simulation for the laboratories assigned to you."
        actions={<Pill tone="cyan">Lab-scoped authority</Pill>}
      />

      <HierarchyStrip
        role="lab_incharge"
        title="You operate under the super admin"
        subtitle="Super admin sets campus policy · you run assigned labs · students manage only their own devices."
        layers={[
          { label: "Reports to", detail: "Super admin · campus policies & people" },
          { label: "Your desk", detail: `${me.name} · ${scopedLabs.map((l) => l.code).join(", ") || "no labs"}` },
          { label: "Students in scope", detail: `${labStudents.length} with devices in your labs` },
        ]}
      />

      <MetricGrid
        cards={[
          { label: "Your labs", value: scopedLabs.length },
          { label: "Students in labs", value: labStudents.length },
          { label: "Connected", value: metrics.connectedDevices },
          { label: "APs online", value: metrics.onlineAccessPoints },
          { label: "Utilization", value: `${metrics.utilizationPct.toFixed(0)}%` },
          { label: "Pending", value: metrics.pendingApprovals },
          { label: "Live events", value: metrics.activeEvents },
          { label: "Alerts", value: metrics.openAlerts },
        ]}
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Approvals in your labs</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D pie · simulated registry</p>
          <PieChart slices={approvalSlices} />
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Lab utilization</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D bars · % of capacity in use</p>
          {utilRows.length ? <ColumnBarChart rows={utilRows} /> : <Empty title="No assigned labs" text="Ask a super admin to assign laboratories." />}
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Live sessions</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D radial · your labs</p>
          {sessionBars.length ? <RadialSessionChart rows={sessionBars} /> : <Empty title="No assigned labs" text="Ask a super admin to assign laboratories." />}
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Device mix</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D pie · scoped devices</p>
          <PieChart
            slices={[
              { label: "Live sessions", value: live.length, color: "#2d6a4f" },
              { label: "Pending", value: approvalSlices[1]?.value ?? 0, color: "#c9852d" },
              { label: "Idle approved", value: Math.max(0, (approvalSlices[0]?.value ?? 0) - live.length), color: "#7fb090" },
            ]}
          />
        </Panel>
      </div>

      <div className="mb-5">
        <SimulationPanel />
      </div>

      {msg && <div className="mb-4"><Notice tone="info">{msg}</Notice></div>}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl text-ink">Lab traffic (scoped)</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Pill>Down {formatMbps(metrics.downlinkMbps)}</Pill>
              <Link className="text-sm font-medium text-[var(--leaf)]" href="/live">Open live desk →</Link>
            </div>
          </div>
          <TrafficChart points={traffic} detailed />
        </Panel>
        <Panel className="viewport-frame min-h-[280px] overflow-hidden p-0">
          <div className="absolute left-3 top-3 z-10"><Pill>Your labs</Pill></div>
          <div className="h-[280px]">
            <SceneBoundary>
              <CampusScene
                labs={scopedLabs}
                infra={infra.filter((n) => !n.labId || labScope.has(n.labId))}
                devices={devices.filter((d) => labScope.has(d.labId))}
                focusId={focusLabId && labScope.has(focusLabId) ? focusLabId : scopedLabs[0]?.id ?? null}
                interior={false}
                selectedDeviceId={null}
                onSelectLab={(id) => { if (labScope.has(id)) setFocusLab(id); }}
                onSelectDevice={() => undefined}
                compact
              />
            </SceneBoundary>
          </div>
          <div className="border-t border-[var(--line)] p-3">
            <Link className="text-sm text-[var(--leaf)]" href="/labs">Open laboratories →</Link>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Utilization</h2>
          {utilRows.length ? <BarChart rows={utilRows} /> : <Empty title="No assigned labs" text="Ask a super admin to assign laboratories." />}
        </Panel>
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Approvals in your labs</h2>
            <Link className="text-xs text-[var(--leaf)]" href="/approvals">Queue</Link>
          </div>
          <ApprovalList
            pending={pending}
            labs={labs}
            policies={policies}
            busy={busy}
            onApprove={async (deviceId, hours, policyId) => {
              setBusy(deviceId);
              const err = await approveDevice(deviceId, hours, policyId, true);
              setMsg(err ?? "Simulated approval recorded. No access point was configured.");
              setBusy(null);
            }}
          />
        </Panel>
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Assigned facilities</h2>
          {scopedLabs.length === 0 ? (
            <Empty title="No laboratories assigned" text="Super admin assigns labs from People." />
          ) : scopedLabs.map((lab) => (
            <div key={lab.id} className="mb-2 rounded-xl border border-[var(--line)] px-3 py-2">
              <p className="text-sm text-ink">{lab.name}</p>
              <p className="font-mono text-[11px] text-muted">{lab.code} · VLAN {lab.vlanId} · cap {lab.capacity}</p>
            </div>
          ))}
        </Panel>
      </div>

      <StaffLower
        live={live}
        devices={devices}
        events={events.filter((e) => e.status === "live" && labScope.has(e.labId))}
        labs={labs}
        alerts={alerts.filter((a) => !a.labId || labScope.has(a.labId))}
      />
    </div>
  );
}

function StudentDashboard({ me }: { me: User }) {
  const labs = useLabLink((s) => s.labs);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const events = useLabLink((s) => s.events);
  const policies = useLabLink((s) => s.policies);

  const myDevices = devices.filter((d) => d.ownerId === me.id);
  const mySessions = activeSessions(sessions).filter((s) => s.userId === me.id);
  const pending = myDevices.filter((d) => d.approval === "pending");
  const approved = myDevices.filter((d) => d.approval === "approved");
  const openEvents = events.filter((e) => e.status === "live" || e.status === "scheduled").slice(0, 6);

  return (
    <div>
      <PageHeader
        kicker="Student desk · self-service"
        title="My network desk"
        text="Your devices, sessions, and events only. Staff approve access; you do not control campus facilities or simulation."
        actions={<Pill tone="slate">Student scope</Pill>}
      />

      <HierarchyStrip
        role="student"
        title="You are at the student layer"
        subtitle="Super admin runs campus · lab incharge runs labs · you manage only your own devices and sessions."
        layers={[
          { label: "Campus", detail: "Super admin · policies & people" },
          { label: "Lab staff", detail: "Incharge · approvals & events in labs" },
          { label: "You", detail: `${me.name} · ${myDevices.length} device(s)` },
        ]}
      />

      <MetricGrid
        cards={[
          { label: "Your devices", value: myDevices.length },
          { label: "Approved", value: approved.length },
          { label: "Awaiting staff", value: pending.length },
          { label: "Live sessions", value: mySessions.length },
          { label: "Open events", value: openEvents.length },
        ]}
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Your device status</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D pie · your registry</p>
          <PieChart
            slices={[
              { label: "Approved", value: approved.length, color: "#2d6a4f" },
              { label: "Awaiting staff", value: pending.length, color: "#c9852d" },
              { label: "Rejected", value: myDevices.filter((d) => d.approval === "rejected").length, color: "#c44b5a" },
            ]}
          />
        </Panel>
        <Panel>
          <h2 className="mb-1 font-display text-xl text-ink">Live vs idle</h2>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">3D bars · session snapshot</p>
          <ColumnBarChart
            rows={[
              { label: "Live", value: mySessions.length, color: "#2d6a4f" },
              { label: "Devices", value: myDevices.length, color: "#7fb090" },
              { label: "Events", value: openEvents.length, color: "#c9852d" },
            ]}
          />
        </Panel>
      </div>

      <Panel className="mb-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">What you can do</p>
        <h2 className="font-display text-xl text-ink">Next steps</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Link href="/devices" className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] px-3 py-3 hover:border-[rgba(45,90,67,0.3)]">
            <p className="text-sm text-ink">Register a device</p>
            <p className="mt-1 text-xs text-muted">Laptop or phone · waits for lab approval</p>
          </Link>
          <Link href="/events" className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] px-3 py-3 hover:border-[rgba(45,90,67,0.3)]">
            <p className="text-sm text-ink">Join an event</p>
            <p className="mt-1 text-xs text-muted">Hackathons and lab sessions</p>
          </Link>
          <Link href="/campus" className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] px-3 py-3 hover:border-[rgba(45,90,67,0.3)]">
            <p className="text-sm text-ink">Explore campus map</p>
            <p className="mt-1 text-xs text-muted">3D view · read-only for students</p>
          </Link>
        </div>
        <div className="mt-4">
          <Notice tone="info">
            Simulation Mode controls are staff-only. Your desk shows personal status, not campus gear toggles.
          </Notice>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Your devices</h2>
            <Link className="text-xs text-[var(--leaf)]" href="/devices">Registry</Link>
          </div>
          {myDevices.length === 0 ? (
            <Empty title="No devices yet" text="Register a laptop or phone from Device Registry." />
          ) : myDevices.map((device) => {
            const lab = labs.find((l) => l.id === device.labId);
            return (
              <div key={device.id} className="mb-2 flex items-center justify-between rounded-xl border border-[var(--line)] px-3 py-2">
                <div>
                  <p className="text-sm text-ink">{device.deviceName}</p>
                  <p className="font-mono text-[11px] text-muted">{device.mac} · {lab?.code ?? "lab"}</p>
                </div>
                <Pill tone={statusTone(device.approval)}>{device.approval}</Pill>
              </div>
            );
          })}
        </Panel>

        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Your sessions</h2>
          {mySessions.length === 0 ? (
            <Empty title="No active sessions" text="After staff approve a device, a simulated session can start." />
          ) : mySessions.map((session) => {
            const device = devices.find((d) => d.id === session.deviceId);
            const policy = policies.find((p) => p.id === session.policyId);
            return (
              <div key={session.id} className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-3 py-2">
                <div>
                  <p className="text-sm text-ink">{device?.deviceName ?? session.deviceId}</p>
                  <p className="font-mono text-[11px] text-muted">
                    {policy?.name ?? "policy"} · expires {formatWhen(session.expiresAt)} · {formatMbps(session.downloadMbps)}
                  </p>
                </div>
                <Pill tone="cyan">simulated</Pill>
              </div>
            );
          })}
        </Panel>
      </div>

      <Panel className="mt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl text-ink">Events you can join</h2>
          <Link className="text-xs text-[var(--leaf)]" href="/events">All events</Link>
        </div>
        {openEvents.length === 0 ? (
          <Empty title="No open events" text="When staff schedule Event Mode, they appear here." />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {openEvents.map((event) => (
              <Link key={event.id} href={`/events/${event.id}`} className="rounded-xl border border-[var(--line)] px-3 py-2 hover:border-[rgba(45,90,67,0.3)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-ink">{event.name}</p>
                  <Pill tone={event.status === "live" ? "cyan" : "slate"}>{event.status}</Pill>
                </div>
                <p className="font-mono text-[11px] text-muted">{labs.find((l) => l.id === event.labId)?.name}</p>
              </Link>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function ApprovalList({
  pending,
  labs,
  policies,
  busy,
  onApprove,
}: {
  pending: { id: string; studentName: string; mac: string; labId: string; approval: string }[];
  labs: { id: string; defaultPolicyId: string }[];
  policies: { id: string }[];
  busy: string | null;
  onApprove: (deviceId: string, hours: number, policyId: string) => Promise<void>;
}) {
  if (pending.length === 0) {
    return <Empty title="Queue is clear" text="New registrations in your scope will appear here." />;
  }
  return (
    <div className="space-y-2">
      {pending.map((device) => (
        <div key={device.id} className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm text-ink">{device.studentName}</p>
              <p className="font-mono text-[11px] text-muted">{device.mac}</p>
            </div>
            <Pill tone={statusTone(device.approval)}>{device.approval}</Pill>
          </div>
          <button
            type="button"
            className="btn-primary mt-2 w-full"
            disabled={busy === device.id}
            onClick={() => {
              const policy = policies.find((p) => p.id === labs.find((l) => l.id === device.labId)?.defaultPolicyId) ?? policies[0];
              void onApprove(device.id, 4, policy.id);
            }}
          >
            Approve + start session
          </button>
        </div>
      ))}
    </div>
  );
}

function StaffLower({
  live,
  devices,
  events,
  labs,
  alerts,
}: {
  live: { id: string; deviceId: string; expiresAt: string; downloadMbps: number }[];
  devices: { id: string; deviceName: string }[];
  events: { id: string; name: string; labId: string }[];
  labs: { id: string; name: string }[];
  alerts: { id: string; title: string; detail: string; severity: string; acknowledged: boolean }[];
}) {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Panel>
        <h2 className="mb-3 font-display text-xl text-ink">Active sessions</h2>
        {live.slice(0, 8).map((session) => {
          const device = devices.find((d) => d.id === session.deviceId);
          return (
            <div key={session.id} className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-3 py-2">
              <div>
                <p className="text-sm text-ink">{device?.deviceName ?? session.deviceId}</p>
                <p className="font-mono text-[11px] text-muted">Expires {formatWhen(session.expiresAt)} · {formatMbps(session.downloadMbps)}</p>
              </div>
              <Pill tone="cyan">simulated</Pill>
            </div>
          );
        })}
        {live.length === 0 && <Empty title="No active sessions" text="Approve a device or join an event to start a simulated session." />}
      </Panel>
      <div className="grid gap-4">
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Live events</h2>
          {events.map((event) => (
            <Link key={event.id} href={`/events/${event.id}`} className="mb-2 block rounded-xl border border-[var(--line)] px-3 py-2 hover:border-[rgba(45,90,67,0.3)]">
              <p className="text-sm text-ink">{event.name}</p>
              <p className="font-mono text-[11px] text-muted">{labs.find((l) => l.id === event.labId)?.name}</p>
            </Link>
          ))}
          {events.length === 0 && <Empty title="No live events" text="Create an Event Mode session for hackathons." />}
        </Panel>
        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Open alerts</h2>
          {alerts.filter((a) => !a.acknowledged).slice(0, 4).map((alert) => (
            <div key={alert.id} className="mb-2 rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.04)] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-ink">{alert.title}</p>
                <Pill tone={alert.severity === "critical" ? "rose" : alert.severity === "warning" ? "amber" : "cyan"}>{alert.severity}</Pill>
              </div>
              <p className="mt-1 text-xs text-muted">{alert.detail}</p>
            </div>
          ))}
          {!alerts.some((a) => !a.acknowledged) && <Empty title="No open alerts" text="Security Center stays quiet until the simulator raises one." />}
        </Panel>
      </div>
    </div>
  );
}
