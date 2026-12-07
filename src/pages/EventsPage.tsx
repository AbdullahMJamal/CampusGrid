"use client";

import { useMemo, useState } from "react";

import Link from "next/link";
import { Empty, Modal, Notice, PageHeader, Panel, Pill, statusTone } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { formatWhen } from "@/lib/format";
import type { EventStatus, UniEvent } from "@/types";

const blank = {
  name: "",
  description: "",
  labId: "",
  start: "",
  end: "",
  maxParticipants: 40,
  maxDevicesPerParticipant: 2,
  accessHours: 8,
  policyId: "",
  status: "scheduled" as EventStatus,
};

export function EventsPage() {
  const me = useMe();
  const events = useLabLink((s) => s.events);
  const labs = useLabLink((s) => s.labs);
  const policies = useLabLink((s) => s.policies);
  const participants = useLabLink((s) => s.participants);
  const createEvent = useLabLink((s) => s.createEvent);
  const updateEvent = useLabLink((s) => s.updateEvent);
  const [filter, setFilter] = useState<EventStatus | "all">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState<string | null>(null);

  const scopedLabs = me?.role === "lab_incharge" ? labs.filter((l) => me.labIds.includes(l.id)) : labs;
  const staff = me?.role === "super_admin" || me?.role === "lab_incharge";

  const rows = useMemo(() => {
    return events.filter((event) => {
      if (filter !== "all" && event.status !== filter) return false;
      if (me?.role === "lab_incharge" && !me.labIds.includes(event.labId)) return false;
      return true;
    });
  }, [events, filter, me]);

  function openCreate() {
    setEditing(null);
    setForm({
      ...blank,
      labId: scopedLabs[0]?.id ?? "",
      policyId: policies[0]?.id ?? "",
      start: new Date(Date.now() + 3600_000).toISOString().slice(0, 16),
      end: new Date(Date.now() + 36_000_000).toISOString().slice(0, 16),
    });
    setError(null);
    setOpen(true);
  }

  function openEdit(event: UniEvent) {
    setEditing(event.id);
    setForm({
      name: event.name,
      description: event.description,
      labId: event.labId,
      start: event.start.slice(0, 16),
      end: event.end.slice(0, 16),
      maxParticipants: event.maxParticipants,
      maxDevicesPerParticipant: event.maxDevicesPerParticipant,
      accessHours: event.accessHours,
      policyId: event.policyId,
      status: event.status,
    });
    setError(null);
    setOpen(true);
  }

  return (
    <div>
      <PageHeader
        kicker="Event Mode"
        title="Events"
        text="Hackathons, workshops, and competitions get temporary network access windows — simulated in this demo."
        actions={staff ? <button type="button" className="btn-primary" onClick={openCreate}>Create event</button> : undefined}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", "live", "scheduled", "draft", "ended"] as const).map((status) => (
          <button key={status} type="button" className={filter === status ? "btn-primary" : "btn-ghost"} onClick={() => setFilter(status)}>
            {status}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <Panel><Empty title="No events" text="Staff can create an Event Mode session for a laboratory." /></Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((event) => {
            const count = participants.filter((p) => p.eventId === event.id).length;
            return (
              <Panel key={event.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl text-ink">{event.name}</h2>
                    <p className="text-sm text-muted">{labs.find((l) => l.id === event.labId)?.name}</p>
                  </div>
                  <Pill tone={statusTone(event.status)}>{event.status}</Pill>
                </div>
                <p className="mt-3 text-sm text-[var(--muted)]">{event.description}</p>
                <p className="mt-3 font-mono text-[11px] text-muted">
                  {formatWhen(event.start)} → {formatWhen(event.end)} · {count}/{event.maxParticipants} participants · {event.accessHours}h access
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link className="btn-primary" href={`/events/${event.id}`}>Open desk</Link>
                  {staff && <button type="button" className="btn-ghost" onClick={() => openEdit(event)}>Edit</button>}
                  <Link className="btn-ghost" href={`/join/${event.id}`}>Join link</Link>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <Modal open={open} title={editing ? "Edit event" : "Create event"} onClose={() => setOpen(false)}>
        <label className="label">Name</label>
        <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label className="label mt-3">Description</label>
        <textarea className="field min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label className="label mt-3">Laboratory</label>
        <select className="field" value={form.labId} onChange={(e) => setForm({ ...form, labId: e.target.value })}>
          {scopedLabs.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
        </select>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="label">Start</label>
            <input className="field" type="datetime-local" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
          </div>
          <div>
            <label className="label">End</label>
            <input className="field" type="datetime-local" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div>
            <label className="label">Participants</label>
            <input className="field" type="number" value={form.maxParticipants} onChange={(e) => setForm({ ...form, maxParticipants: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Devices / person</label>
            <input className="field" type="number" value={form.maxDevicesPerParticipant} onChange={(e) => setForm({ ...form, maxDevicesPerParticipant: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Access hours</label>
            <input className="field" type="number" value={form.accessHours} onChange={(e) => setForm({ ...form, accessHours: Number(e.target.value) })} />
          </div>
        </div>
        <label className="label mt-3">Bandwidth policy</label>
        <select className="field" value={form.policyId} onChange={(e) => setForm({ ...form, policyId: e.target.value })}>
          {policies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="label mt-3">Status</label>
        <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EventStatus })}>
          <option value="draft">draft</option>
          <option value="scheduled">scheduled</option>
          <option value="live">live</option>
          <option value="ended">ended</option>
        </select>
        {error && <div className="mt-3"><Notice tone="err">{error}</Notice></div>}
        <button
          type="button"
          className="btn-primary mt-4 w-full"
          onClick={() => {
            const payload = {
              ...form,
              start: new Date(form.start).toISOString(),
              end: new Date(form.end).toISOString(),
            };
            const err = editing ? updateEvent(editing, payload) : createEvent(payload);
            setError(err);
            if (!err) setOpen(false);
          }}
        >
          {editing ? "Save event" : "Create event"}
        </button>
      </Modal>
    </div>
  );
}
