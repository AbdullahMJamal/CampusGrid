"use client";

import { useMemo, useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Empty, Notice, PageHeader, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { downloadText, formatWhen } from "@/lib/format";

export function EventDetailPage() {
  const params = useParams();
  const eventId = params.eventId as string | undefined;
  const me = useMe();
  const events = useLabLink((s) => s.events);
  const labs = useLabLink((s) => s.labs);
  const participants = useLabLink((s) => s.participants);
  const sessions = useLabLink((s) => s.sessions);
  const devices = useLabLink((s) => s.devices);
  const importParticipants = useLabLink((s) => s.importParticipants);
  const reviewParticipant = useLabLink((s) => s.reviewParticipant);
  const [csv, setCsv] = useState("name,email,student_id,mac\n");
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const event = events.find((e) => e.id === eventId);
  const staff = me?.role === "super_admin" || (me?.role === "lab_incharge" && event && me.labIds.includes(event.labId));
  const roster = useMemo(() => participants.filter((p) => p.eventId === eventId), [participants, eventId]);
  const joinUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/join/${eventId}`;

  if (!event) {
    return <Panel><Empty title="Event not found" text="Return to the events board and pick another session." /></Panel>;
  }

  const active = sessions.filter((s) => s.eventId === event.id && s.status === "active");

  return (
    <div>
      <PageHeader
        kicker="Event Mode desk"
        title={event.name}
        text={event.description}
        actions={
          <div className="flex flex-wrap gap-2">
            <Pill tone={statusTone(event.status)}>{event.status}</Pill>
            <Link className="btn-ghost" href="/events">All events</Link>
          </div>
        }
      />

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Laboratory</p>
          <p className="mt-1 text-ink">{labs.find((l) => l.id === event.labId)?.name}</p>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Window</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{formatWhen(event.start)} → {formatWhen(event.end)}</p>
        </Panel>
        <Panel>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Roster</p>
          <p className="mt-1 font-display text-3xl text-ink">{roster.length}/{event.maxParticipants}</p>
          <p className="mt-2 text-sm text-muted">{active.length} simulated sessions linked</p>
        </Panel>
        <Panel className="flex items-center gap-4">
          <QRCodeSVG value={joinUrl} size={96} bgColor="transparent" fgColor="#2d5a43" />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">QR registration</p>
            <p className="mt-1 break-all text-xs text-[var(--leaf)]">{joinUrl}</p>
            <Link className="mt-2 inline-block text-sm text-[var(--leaf)]" href={`/join/${event.id}`}>Open join form</Link>
          </div>
        </Panel>
      </div>

      {staff && (
        <Panel className="mb-4">
          <h2 className="font-display text-xl text-ink">Import participants (CSV)</h2>
          <p className="mt-1 text-sm text-muted">Headers: name, email, student_id, mac (optional)</p>
          <textarea className="field mt-3 min-h-28 font-mono text-xs" value={csv} onChange={(e) => setCsv(e.target.value)} />
          {importMsg && <div className="mt-3"><Notice tone="info">{importMsg}</Notice></div>}
          <button
            type="button"
            className="btn-primary mt-3"
            onClick={() => {
              const result = importParticipants(event.id, csv);
              if ("error" in result) setImportMsg(result.error);
              else setImportMsg(`Added ${result.added}. ${result.errors.length ? result.errors.slice(0, 3).join(" · ") : ""}`);
            }}
          >
            Import CSV
          </button>
        </Panel>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel className="overflow-x-auto">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-ink">Participants</h2>
            <button
              type="button"
              className="btn-ghost text-xs"
              onClick={() => {
                const body = ["name,email,student_id,mac,status"]
                  .concat(roster.map((p) => [p.name, p.email, p.studentId, p.deviceMac ?? "", p.status].join(",")))
                  .join("\n");
                downloadText(`${event.name.replace(/\s+/g, "-").toLowerCase()}-roster.csv`, body);
              }}
            >
              Export report
            </button>
          </div>
          {roster.length === 0 ? (
            <Empty title="Roster empty" text="Import a CSV or share the QR join link." />
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="pb-2 pr-2">Participant</th>
                  <th className="pb-2 pr-2">MAC</th>
                  <th className="pb-2 pr-2">Status</th>
                  <th className="pb-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((person) => (
                  <tr key={person.id} className="border-t border-[var(--line)]">
                    <td className="py-2 pr-2">
                      <p className="text-ink">{person.name}</p>
                      <p className="font-mono text-[11px] text-muted">{person.email}</p>
                    </td>
                    <td className="py-2 pr-2 font-mono text-xs text-[var(--leaf)]">{person.deviceMac ?? "—"}</td>
                    <td className="py-2 pr-2"><Pill tone={statusTone(person.status)}>{person.status}</Pill></td>
                    <td className="py-2">
                      {staff && person.status === "registered" && (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="btn-primary px-2 py-1 text-xs"
                            disabled={busy === person.id}
                            onClick={async () => {
                              setBusy(person.id);
                              const err = await reviewParticipant(person.id, true);
                              if (err) setImportMsg(err);
                              setBusy(null);
                            }}
                          >
                            Approve access
                          </button>
                          <button type="button" className="btn-danger px-2 py-1 text-xs" onClick={() => reviewParticipant(person.id, false)}>
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel>
          <h2 className="mb-3 font-display text-xl text-ink">Active connections</h2>
          {active.length === 0 ? (
            <Empty title="No linked sessions" text="Approving a participant with a MAC starts a simulated session." />
          ) : active.map((session) => {
            const device = devices.find((d) => d.id === session.deviceId);
            return (
              <div key={session.id} className="mb-2 rounded-xl border border-[var(--line)] px-3 py-2">
                <p className="text-sm text-ink">{device?.deviceName ?? session.deviceId}</p>
                <p className="font-mono text-[11px] text-muted">{device?.mac} · expires {formatWhen(session.expiresAt)}</p>
                <Pill tone="amber">provisioning simulated</Pill>
              </div>
            );
          })}
        </Panel>
      </div>
    </div>
  );
}
