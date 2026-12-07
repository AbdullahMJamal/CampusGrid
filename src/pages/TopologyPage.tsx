"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Empty, PageHeader, Panel, Pill, SceneBoundary, statusTone } from "@/components/ui";
import { TopologyIsometric } from "@/components/scenes/TopologyIsometric";
import { buildTopology } from "@/components/scenes/topologyData";
import { useLabLink } from "@/data/store";
import { formatMbps } from "@/lib/format";
import { activeSessions } from "@/lib/metrics";

const TopologyScene = dynamic(
  () => import("@/components/scenes/TopologyScene").then((m) => m.TopologyScene),
  { ssr: false, loading: () => <div className="grid h-full min-h-[320px] place-items-center text-sm text-muted">Loading topology…</div> },
);

export function TopologyPage() {
  const infra = useLabLink((s) => s.infra);
  const devices = useLabLink((s) => s.devices);
  const sessions = useLabLink((s) => s.sessions);
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [useWebGL, setUseWebGL] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>("cr-1");

  useEffect(() => {
    const view = new URLSearchParams(window.location.search).get("view");
    if (view === "webgl") {
      setMode("3d");
      setUseWebGL(true);
    } else if (view === "2d" || view === "3d") {
      setMode(view);
      setUseWebGL(false);
    }
  }, []);

  const nodes = useMemo(() => buildTopology(infra, devices), [infra, devices]);
  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  const live = activeSessions(sessions);

  const sessionForDevice = selected && "mac" in selected.detail && "deviceName" in selected.detail
    ? live.find((s) => s.deviceId === selected.id)
    : undefined;

  return (
    <div>
      <PageHeader
        kicker="Path visualization"
        title="Network Topology"
        text="Gateway → firewall → core → switches → access points → endpoints. Metrics are simulated."
        actions={
          <div className="flex gap-2">
            <button type="button" className={mode === "3d" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("3d")}>3D</button>
            <button type="button" className={mode === "2d" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("2d")}>2D</button>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel className="viewport-frame min-h-[520px] overflow-hidden p-0">
          {mode === "3d" ? (
            <div className="h-[520px] md:h-[640px]">
              {useWebGL ? (
                <SceneBoundary>
                  <TopologyScene nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} />
                </SceneBoundary>
              ) : (
                <TopologyIsometric nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} />
              )}
            </div>
          ) : (
            <svg viewBox="0 0 900 520" className="h-[520px] w-full bg-[#050914] md:h-[640px]">
              {nodes.filter((n) => n.parentId).map((node) => {
                const parent = nodes.find((p) => p.id === node.parentId);
                if (!parent) return null;
                const x1 = 450 + parent.position[0] * 28;
                const y1 = 80 + parent.position[2] * 28;
                const x2 = 450 + node.position[0] * 28;
                const y2 = 80 + node.position[2] * 28;
                return (
                  <line
                    key={`${parent.id}-${node.id}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={node.status === "offline" ? "#ff6b8a" : "#2d5a43"}
                    strokeOpacity={0.45}
                    strokeWidth={1.5}
                  />
                );
              })}
              {nodes.map((node) => {
                const x = 450 + node.position[0] * 28;
                const y = 80 + node.position[2] * 28;
                const active = node.id === selectedId;
                return (
                  <g key={node.id} onClick={() => setSelectedId(node.id)} className="cursor-pointer">
                    <circle
                      cx={x}
                      cy={y}
                      r={active ? 10 : 7}
                      fill={node.status === "offline" ? "#ff6b8a" : node.status === "degraded" ? "#ffc46b" : "#2d5a43"}
                      opacity={0.9}
                    />
                    <text x={x} y={y + 22} textAnchor="middle" fill="#cbd5e1" fontSize="10">{node.name}</text>
                  </g>
                );
              })}
            </svg>
          )}
        </Panel>

        <Panel>
          <h2 className="font-display text-xl text-ink">Node detail</h2>
          {!selected ? (
            <Empty title="Select a node" text="Click any gateway, switch, AP, or endpoint." />
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-lg text-ink">{selected.name}</p>
              <div className="flex flex-wrap gap-2">
                <Pill>{selected.kind.replace("_", " ")}</Pill>
                <Pill tone={statusTone(selected.status)}>{selected.status}</Pill>
                <Pill tone="amber">simulated</Pill>
              </div>
              {"ip" in selected.detail && (
                <>
                  <p className="font-mono text-xs text-muted">IP {selected.detail.ip}</p>
                  <p className="font-mono text-xs text-muted">MAC {selected.detail.mac}</p>
                  {"latencyMs" in selected.detail && (
                    <p className="text-sm text-[var(--muted)]">
                      Latency {selected.detail.latencyMs} ms · Loss {selected.detail.packetLossPct}% · Uptime {selected.detail.uptimePct}%
                    </p>
                  )}
                </>
              )}
              {"deviceName" in selected.detail && (
                <>
                  <p className="text-sm text-[var(--muted)]">{selected.detail.studentName} · {selected.detail.email}</p>
                  <p className="font-mono text-xs text-muted">{selected.detail.mac}</p>
                  {sessionForDevice && (
                    <p className="text-sm text-[var(--leaf)]">
                      Session traffic {formatMbps(sessionForDevice.downloadMbps)} down / {formatMbps(sessionForDevice.uploadMbps)} up
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
