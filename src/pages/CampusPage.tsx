"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { SimulationPanel } from "@/components/SimulationPanel";
import { Empty, Notice, PageHeader, Panel, Pill, SceneBoundary, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatWhen } from "@/lib/format";
import { activeSessions, labStatus } from "@/lib/metrics";

const CampusScene = dynamic(
  () => import("@/components/scenes/CampusScene").then((m) => m.CampusScene),
  { ssr: false, loading: () => <div className="grid h-full min-h-[320px] place-items-center text-sm text-muted">Loading campus…</div> },
);

/** Map 3D lab positions onto the campus aerial photo (percent left/top). */
const MAP_PIN: Record<string, { left: string; top: string }> = {
  "lab-innovation": { left: "28%", top: "38%" },
  "lab-networks": { left: "62%", top: "34%" },
  "lab-robotics": { left: "48%", top: "62%" },
};

export function CampusPage() {
  const me = useMe();
  const labs = useLabLink((s) => s.labs);
  const infra = useLabLink((s) => s.infra);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const focusLabId = useLabLink((s) => s.focusLabId);
  const setFocusLab = useLabLink((s) => s.setFocusLab);
  const paused = useLabLink((s) => s.paused);
  const simSpeed = useLabLink((s) => s.simSpeed);
  const setPaused = useLabLink((s) => s.setPaused);
  const setSimSpeed = useLabLink((s) => s.setSimSpeed);
  const injectSimLoad = useLabLink((s) => s.injectSimLoad);
  const simulateDisconnect = useLabLink((s) => s.simulateDisconnect);
  const flipLabAccessPoint = useLabLink((s) => s.flipLabAccessPoint);
  const setInfraStatus = useLabLink((s) => s.setInfraStatus);
  const [interior, setInterior] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [simOpen, setSimOpen] = useState(true);
  const [simMsg, setSimMsg] = useState<string | null>(null);
  const [simErr, setSimErr] = useState<string | null>(null);
  const [mode, setMode] = useState<"map" | "3d">("map");

  useEffect(() => {
    const view = new URLSearchParams(window.location.search).get("view");
    if (view === "map" || view === "2d") setMode("map");
    if (view === "3d") setMode("3d");
  }, []);

  const staff = me?.role === "super_admin" || me?.role === "lab_incharge";

  const scopedLabs = useMemo(() => {
    if (!me || me.role === "super_admin" || me.role === "student") return labs;
    return labs.filter((lab) => me.labIds.includes(lab.id));
  }, [labs, me]);

  const focus = labs.find((lab) => lab.id === focusLabId) ?? null;
  const selected = devices.find((d) => d.id === selectedDeviceId) ?? null;
  const labDevices = devices.filter((d) => d.labId === focusLabId);
  const labSessions = activeSessions(sessions).filter((s) => s.labId === focusLabId);
  const aps = infra.filter((i) => i.kind === "access_point" && i.labId === focusLabId);
  const labSwitch = infra.find((i) => i.kind === "switch" && i.labId === focusLabId);
  const focusStatus = focus ? labStatus(focus.id, infra) : null;

  const runSim = (fn: () => string | null, ok: string) => {
    const result = fn();
    if (result) {
      setSimErr(result);
      setSimMsg(null);
    } else {
      setSimErr(null);
      setSimMsg(ok);
    }
  };

  return (
    <div>
      <PageHeader
        kicker="Spatial operations"
        title="Smart Campus"
        text={
          staff
            ? "Inspect labs in 3D and drive the campus simulator — pause ticks, spike load, or flip radios for the focused building."
            : "Select a laboratory building to inspect simulated radios and your connected devices."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <div className="flex gap-2">
              <button type="button" className={mode === "map" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("map")}>
                Map
              </button>
              <button type="button" className={mode === "3d" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("3d")}>
                3D
              </button>
            </div>
            {staff ? (
              <button
                type="button"
                className={simOpen ? "btn-primary" : "btn-ghost"}
                onClick={() => setSimOpen((value) => !value)}
              >
                Simulation mode · {paused ? "paused" : "running"}
              </button>
            ) : (
              <Pill tone="amber">Simulation mode · view only</Pill>
            )}
            {focus && mode === "3d" && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setInterior((value) => !value)}
              >
                {interior ? "Back to campus" : "Enter laboratory"}
              </button>
            )}
          </div>
        }
      />

      {staff && simOpen && (
        <div className="mb-4 space-y-4">
          <SimulationPanel compact />

          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--amber)]">Focused lab controls</p>
                <h2 className="font-display text-xl text-ink">
                  {focus ? `${focus.code} · ${focus.name}` : "Select a building first"}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Actions update the 3D campus immediately. No physical access point is contacted.
                </p>
              </div>
              {focusStatus && <Pill tone={statusTone(focusStatus)}>{focusStatus}</Pill>}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={paused ? "btn-primary" : "btn-ghost"} onClick={() => setPaused(!paused)}>
                {paused ? "Resume ticker" : "Pause ticker"}
              </button>
              {([1, 2, 4] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  className={simSpeed === speed ? "btn-primary" : "btn-ghost"}
                  onClick={() => setSimSpeed(speed)}
                >
                  {speed}×
                </button>
              ))}
              <button
                type="button"
                className="btn-ghost"
                onClick={() => runSim(injectSimLoad, "Simulated load injected into sessions in your scope.")}
              >
                Inject load
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => runSim(simulateDisconnect, "One simulated session was disconnected.")}
              >
                Disconnect a session
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={!focus}
                onClick={() => {
                  if (!focus) return;
                  runSim(() => flipLabAccessPoint(focus.id), `${focus.code} access point toggled — watch the building status.`);
                }}
              >
                Flip this lab AP
              </button>
              {labSwitch && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    const next = labSwitch.status === "online" ? "offline" : "online";
                    runSim(
                      () => setInfraStatus(labSwitch.id, next),
                      `${labSwitch.name} marked ${next} in the simulator.`,
                    );
                  }}
                >
                  Flip lab switch · {labSwitch.status}
                </button>
              )}
            </div>

            {focus && (
              <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-muted">
                <span>{labSessions.length} live sessions</span>
                <span>·</span>
                <span>{labDevices.filter((d) => d.connection === "online").length} online devices</span>
                <span>·</span>
                <span>
                  {aps.filter((a) => a.status === "online").length}/{aps.length} APs online
                </span>
              </div>
            )}

            {(simMsg || simErr) && (
              <div className="mt-3">
                <Notice tone={simErr ? "err" : "ok"}>{simErr ?? simMsg}</Notice>
              </div>
            )}
          </Panel>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel className="viewport-frame min-h-[520px] overflow-hidden p-0">
          <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-2">
            <Pill>{mode === "map" ? "Campus map" : "3D campus"}</Pill>
            {mode === "map" && <Pill tone="cyan">Level 1</Pill>}
            {staff && mode === "3d" && <Pill tone={paused ? "rose" : "amber"}>{paused ? "sim paused" : `${simSpeed}× sim`}</Pill>}
            {focus && <Pill tone="cyan">{focus.code}</Pill>}
          </div>
          <div className="h-[520px] md:h-[640px]">
            {mode === "map" ? (
              <div className="relative h-full w-full bg-[#0a140e]">
                <img
                  src="/campus-aerial.jpg?v=campus-clean1"
                  alt="Campus aerial map with laboratory markers"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a140e]/55 via-transparent to-[#0a140e]/25" />
                <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  {[
                    ["lab-innovation", "lab-networks"],
                    ["lab-networks", "lab-robotics"],
                    ["lab-innovation", "lab-robotics"],
                  ].map(([from, to]) => {
                    const a = MAP_PIN[from];
                    const b = MAP_PIN[to];
                    if (!a || !b) return null;
                    const offline = labStatus(to, infra) === "offline" || labStatus(from, infra) === "offline";
                    return (
                      <line
                        key={`${from}-${to}`}
                        x1={parseFloat(a.left)}
                        y1={parseFloat(a.top)}
                        x2={parseFloat(b.left)}
                        y2={parseFloat(b.top)}
                        stroke={offline ? "#ff6b8a" : "#7fb090"}
                        strokeOpacity={0.7}
                        strokeWidth={0.4}
                        strokeDasharray="1.4 0.9"
                      />
                    );
                  })}
                </svg>
                {scopedLabs.map((lab) => {
                  const pin = MAP_PIN[lab.id] ?? { left: "50%", top: "50%" };
                  const status = labStatus(lab.id, infra);
                  const selected = lab.id === focusLabId;
                  const tone = status === "offline" ? "text-[#ff9bb0]" : status === "degraded" ? "text-[#ffc46b]" : "text-[var(--mint)]";
                  return (
                    <button
                      key={lab.id}
                      type="button"
                      style={{ left: pin.left, top: pin.top }}
                      className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-xl border px-3 py-2 text-left shadow-lg backdrop-blur-md transition ${
                        selected
                          ? "border-[rgba(127,176,144,0.65)] bg-[#0a140e]/92"
                          : "border-[rgba(127,176,144,0.28)] bg-[#0a140e]/78 hover:border-[rgba(127,176,144,0.5)]"
                      }`}
                      onClick={() => {
                        setFocusLab(lab.id);
                        setInterior(false);
                        setSelectedDeviceId(null);
                      }}
                    >
                      <div className="font-display text-sm text-white">{lab.name}</div>
                      <div className={`font-mono text-[10px] uppercase tracking-[0.14em] ${tone}`}>
                        {status} · VLAN {lab.vlanId}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <SceneBoundary>
                <CampusScene
                  labs={scopedLabs}
                  infra={infra}
                  devices={devices}
                  focusId={focusLabId}
                  interior={interior && Boolean(focus)}
                  selectedDeviceId={selectedDeviceId}
                  onSelectLab={(id) => {
                    setFocusLab(id);
                    setInterior(false);
                    setSelectedDeviceId(null);
                  }}
                  onSelectDevice={setSelectedDeviceId}
                />
              </SceneBoundary>
            )}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h2 className="font-display text-xl text-ink">Laboratories</h2>
            <div className="mt-3 space-y-2">
              {scopedLabs.map((lab) => {
                const status = labStatus(lab.id, infra);
                return (
                  <button
                    key={lab.id}
                    type="button"
                    className={`w-full rounded-xl border px-3 py-2 text-left ${lab.id === focusLabId ? "border-[rgba(45,90,67,0.35)] bg-[rgba(45,90,67,0.08)]" : "border-[var(--line)] bg-[rgba(20,36,28,0.04)] hover:border-[rgba(45,90,67,0.25)]"}`}
                    onClick={() => {
                      setFocusLab(lab.id);
                      setInterior(false);
                      setSelectedDeviceId(null);
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-ink">{lab.name}</p>
                      <Pill tone={statusTone(status)}>{status}</Pill>
                    </div>
                    <p className="font-mono text-[11px] text-muted">{lab.building} · VLAN {lab.vlanId}</p>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <h2 className="font-display text-xl text-ink">{focus?.name ?? "Select a lab"}</h2>
            {!focus ? (
              <Empty title="No laboratory focused" text="Click a building in the campus view." />
            ) : (
              <div className="mt-3 space-y-3 text-sm text-[var(--muted)]">
                <p>{focus.note}</p>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  {labSessions.length} simulated sessions · {labDevices.filter((d) => d.connection === "online").length} online devices · {aps.filter((a) => a.status === "online").length}/{aps.length} APs
                </p>
                {staff && (
                  <button
                    type="button"
                    className="btn-ghost w-full"
                    onClick={() => runSim(() => flipLabAccessPoint(focus.id), `${focus.code} AP flipped — status pill updates above.`)}
                  >
                    Simulate AP outage / restore
                  </button>
                )}
                <button type="button" className="btn-primary w-full" onClick={() => setInterior(true)}>
                  Open 3D laboratory
                </button>
              </div>
            )}
          </Panel>

          <Panel>
            <h2 className="font-display text-xl text-ink">Selection</h2>
            {!selected ? (
              <Empty title="No device selected" text="Enter a lab and click a laptop or phone node." />
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-ink">{selected.deviceName}</p>
                <p className="font-mono text-xs text-muted">{selected.mac}</p>
                <div className="flex flex-wrap gap-2">
                  <Pill tone={statusTone(selected.approval)}>{selected.approval}</Pill>
                  <Pill tone={statusTone(selected.connection)}>{selected.connection}</Pill>
                </div>
                <p className="text-xs text-muted">{selected.studentName} · registered {formatWhen(selected.registeredAt)}</p>
                {selected.accessExpiresAt && (
                  <p className="text-xs text-[var(--amber)]">Access window ends {formatWhen(selected.accessExpiresAt)}</p>
                )}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
