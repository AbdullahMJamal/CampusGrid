"use client";

import { useState } from "react";
import { SEED_STAFF } from "@/data/seed";
import { SimulationPanel } from "@/components/SimulationPanel";
import { Notice, PageHeader, Panel, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";

export function SettingsPage() {
  const me = useMe();
  const institution = useLabLink((s) => s.institution);
  const uplinkMbps = useLabLink((s) => s.uplinkMbps);
  const guideEnabled = useLabLink((s) => s.guideEnabled);
  const setInstitution = useLabLink((s) => s.setInstitution);
  const setUplink = useLabLink((s) => s.setUplink);
  const setGuideEnabled = useLabLink((s) => s.setGuideEnabled);
  const startGuide = useLabLink((s) => s.startGuide);
  const reseed = useLabLink((s) => s.reseed);
  const testLiveProvider = useLabLink((s) => s.testLiveProvider);
  const [name, setName] = useState(institution);
  const [uplink, setUplinkLocal] = useState(uplinkMbps);
  const [liveMsg, setLiveMsg] = useState<string | null>(null);
  const staff = me?.role === "super_admin" || me?.role === "lab_incharge";

  return (
    <div>
      <PageHeader
        kicker="System"
        title="Settings"
        text="Tutorial, simulation controls, and campus profile for this demo environment."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-display text-xl text-ink">Interactive tutorial</h2>
          <p className="mt-2 text-sm text-muted">
            When on, first-time sign-ins for every role get a short guided tour of their desk. You can restart it anytime.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Pill tone={guideEnabled ? "cyan" : "slate"}>{guideEnabled ? "tutorial on" : "tutorial off"}</Pill>
            <button type="button" className="btn-ghost" onClick={() => setGuideEnabled(!guideEnabled)}>
              {guideEnabled ? "Turn tutorial off" : "Turn tutorial on"}
            </button>
            <button type="button" className="btn-primary" onClick={startGuide}>
              Start tutorial now
            </button>
          </div>
        </Panel>

        {staff ? (
          <Panel>
            <h2 className="font-display text-xl text-ink">Demo utilities</h2>
            <p className="mt-2 text-sm text-muted">Reseed and provider probes. Live simulation controls are on Command and below.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {me?.role === "super_admin" && (
                <button type="button" className="btn-danger" onClick={() => reseed()}>
                  Reseed demo campus
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={async () => setLiveMsg(await testLiveProvider())}>
                Test LiveNetworkProvider
              </button>
            </div>
            {liveMsg && <div className="mt-3"><Notice tone="info">{liveMsg}</Notice></div>}
          </Panel>
        ) : (
          <Panel>
            <h2 className="font-display text-xl text-ink">Simulation mode</h2>
            <p className="mt-2 text-sm text-muted">
              The campus runs as a simulator. Students see personal devices and sessions only — pause, speed, and AP flips are staff facilities.
            </p>
            <div className="mt-4"><Pill tone="slate">Student · no simulation controls</Pill></div>
          </Panel>
        )}
      </div>

      {staff && (
        <div className="mt-4">
          <SimulationPanel />
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-display text-xl text-ink">Institution profile</h2>
          {me?.role === "super_admin" ? (
            <>
              <label className="label mt-4">Institution name</label>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
              <label className="label mt-3">Simulated uplink (Mbps)</label>
              <input className="field" type="number" value={uplink} onChange={(e) => setUplinkLocal(Number(e.target.value))} />
              <button
                type="button"
                className="btn-primary mt-4"
                onClick={() => {
                  setInstitution(name);
                  setUplink(uplink);
                }}
              >
                Save profile
              </button>
            </>
          ) : (
            <div className="mt-4 space-y-2 text-sm text-[var(--muted)]">
              <p>{institution}</p>
              <p className="font-mono text-xs text-muted">Uplink capacity {uplinkMbps} Mbps (simulated)</p>
              <Notice tone="info">Only a super admin can edit institution settings.</Notice>
            </div>
          )}
        </Panel>

        <Panel>
          <h2 className="font-display text-xl text-ink">Campus fixtures</h2>
          <p className="mt-1 text-sm text-muted">
            Super admin and Lab incharge open from the landing page with one click (no passwords). Create account stays student-only.
          </p>
          <div className="mt-4">
            <Notice tone="info">Use landing staff desks to approve student device requests in this browser demo.</Notice>
          </div>
          <div className="mt-4 grid gap-2">
            {SEED_STAFF.map((account) => (
              <div key={account.email} className="rounded-xl border border-[var(--line)] px-3 py-2">
                <p className="text-sm text-ink">{account.role}</p>
                <p className="font-mono text-[11px] text-muted">{account.email}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="mt-4">
        <h2 className="font-display text-xl text-ink">Signed in as</h2>
        <p className="mt-2 text-ink">{me?.name}</p>
        <p className="font-mono text-xs text-muted">{me?.email} · {me?.role}</p>
      </Panel>
    </div>
  );
}
