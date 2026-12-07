"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DemoDisclaimer } from "@/components/DemoDisclaimer";
import { Empty, Notice, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatWhen } from "@/lib/format";

export function JoinEventPage() {
  const routeParams = useParams();
  const eventId = routeParams.eventId as string | undefined;
  const me = useMe();
  const events = useLabLink((s) => s.events);
  const labs = useLabLink((s) => s.labs);
  const registerParticipant = useLabLink((s) => s.registerParticipant);
  const event = events.find((e) => e.id === eventId);
  const [name, setName] = useState(me?.name ?? "");
  const [email, setEmail] = useState(me?.email ?? "");
  const [studentId, setStudentId] = useState(me?.studentId ?? "");
  const [deviceMac, setDeviceMac] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!event) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--canvas)] px-4">
        <Panel className="w-full max-w-lg">
          <DemoDisclaimer tone="light" />
          <div className="mt-4">
            <Empty title="Demo event not found" text="This is a simulation link only. Open Events in the demo app for a current practice QR." />
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[var(--canvas)] px-4 py-10">
      <form
        className="glass w-full max-w-lg rounded-3xl p-6"
        onSubmit={(eventSubmit) => {
          eventSubmit.preventDefault();
          if (!understood) {
            setError("Confirm you understand this is a demo simulation before continuing.");
            return;
          }
          const err = registerParticipant(event.id, { name, email, studentId, deviceMac: deviceMac || undefined });
          setError(err);
          if (!err) setDone(true);
        }}
      >
        <DemoDisclaimer tone="light" />

        <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--leaf)]">Practice form · fictional details only</p>
        <h1 className="mt-2 font-display text-4xl text-ink">{event.name}</h1>
        <p className="mt-2 text-sm text-muted">{event.description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Pill tone={statusTone(event.status)}>{event.status}</Pill>
          <Pill>{labs.find((l) => l.id === event.labId)?.name}</Pill>
          <Pill tone="amber">Simulation</Pill>
        </div>
        <p className="mt-3 font-mono text-[11px] text-muted">{formatWhen(event.start)} → {formatWhen(event.end)}</p>
        <Notice tone="info">
          Submitting only updates the local browser demo roster. It does not grant real network access or configure a physical access point.
        </Notice>

        {done ? (
          <div className="mt-6 space-y-3">
            <Notice tone="ok">You are on the demo participant list. In simulation, a lab incharge desk can approve temporary internet access.</Notice>
            <Link className="btn-primary inline-flex" href={me ? `/events/${event.id}` : "/login"}>Continue in demo</Link>
          </div>
        ) : (
          <>
            <label className="label mt-5">Sample full name (fictional)</label>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Fictional name" autoComplete="off" name="demo-name" />
            <label className="label mt-3">Sample email (fictional)</label>
            <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="demo@example.com" autoComplete="off" name="demo-email" />
            <label className="label mt-3">Sample student ID (fictional)</label>
            <input className="field" value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="DEMO-0000" autoComplete="off" name="demo-student-id" />
            <label className="label mt-3">Sample device MAC (optional, fictional)</label>
            <input className="field" value={deviceMac} onChange={(e) => setDeviceMac(e.target.value)} placeholder="AA:BB:CC:DD:EE:FF" autoComplete="off" name="demo-mac" />

            <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.03)] px-3 py-3 text-[13px] leading-snug text-ink">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={understood}
                onChange={(e) => setUnderstood(e.target.checked)}
              />
              <span>
                I understand this is an <strong>unofficial CampusGrid classroom simulator</strong>, not a real university or Wi‑Fi login, and I will only enter fictional sample data.
              </span>
            </label>

            {error && <div className="mt-3"><Notice tone="err">{error}</Notice></div>}
            <button className="btn-primary mt-5 w-full" type="submit" disabled={!understood}>
              Register for demo event
            </button>
            <p className="mt-3 text-center text-[11px] text-muted">
              Unofficial simulator · sample branding only · not a campus portal
            </p>
          </>
        )}
      </form>
    </div>
  );
}
