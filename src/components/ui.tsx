"use client";

import { Component, useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { useLabLink } from "@/data/store";

export function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  const dark = className.includes("viewport-frame") || className.includes("glass-dark");
  return (
    <section className={`${dark ? "glass-dark" : "glass"} rounded-2xl p-4 ${className}`}>
      {children}
    </section>
  );
}

export function PageHeader({ kicker, title, text, actions }: { kicker: string; title: string; text?: string; actions?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--leaf)]">{kicker}</p>
        <h1 className="font-display text-3xl text-ink md:text-4xl">{title}</h1>
        {text && <p className="mt-1 max-w-2xl text-sm text-muted">{text}</p>}
      </div>
      {actions}
    </header>
  );
}

export function Pill({ tone = "cyan", children }: { tone?: "cyan" | "amber" | "rose" | "slate" | "violet"; children: ReactNode }) {
  const tones = {
    cyan: "border-[rgba(45,90,67,0.35)] bg-[rgba(45,90,67,0.1)] text-[var(--leaf)]",
    amber: "border-[rgba(201,133,45,0.35)] bg-[rgba(201,133,45,0.1)] text-[#8a5a14]",
    rose: "border-[rgba(196,75,90,0.35)] bg-[rgba(196,75,90,0.1)] text-[#9e3040]",
    slate: "border-[var(--line)] bg-[rgba(20,36,28,0.04)] text-muted",
    violet: "border-[rgba(45,90,67,0.25)] bg-[rgba(127,176,144,0.15)] text-[var(--leaf)]",
  };
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] ${tones[tone]}`}>{children}</span>;
}

export function statusTone(status: string): "cyan" | "amber" | "rose" | "slate" | "violet" {
  if (status === "online" || status === "approved" || status === "active" || status === "live" || status === "authorized") return "cyan";
  if (status === "pending" || status === "degraded" || status === "scheduled" || status === "registered") return "amber";
  if (status === "rejected" || status === "revoked" || status === "offline" || status === "critical" || status === "expired" || status === "quarantined") return "rose";
  if (status === "ended" || status === "draft") return "slate";
  return "violet";
}

export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(10,20,14,0.55)] p-4" onClick={onClose}>
      <div className="glass max-h-[90vh] w-full max-w-xl overflow-auto rounded-2xl p-5" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-ink">{title}</h2>
          <button type="button" className="btn-ghost px-2" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "err" | "ok"; children: ReactNode }) {
  const tones = {
    info: "border-[rgba(45,90,67,0.25)] bg-[rgba(45,90,67,0.06)] text-[var(--leaf)]",
    err: "border-[rgba(196,75,90,0.35)] bg-[rgba(196,75,90,0.08)] text-[#9e3040]",
    ok: "border-[rgba(45,90,67,0.3)] bg-[rgba(127,176,144,0.15)] text-[var(--leaf)]",
  };
  return <p className={`rounded-xl border px-3 py-2 text-sm ${tones[tone]}`}>{children}</p>;
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
      <p className="font-display text-xl text-ink">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

export function AccessDenied() {
  return <Panel><Empty title="This desk is assigned to another role" text="Your account can keep working from the pages in the sidebar." /></Panel>;
}

export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) {
      return <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">This browser could not start the 3D view. The rest of CampusGrid still works.</div>;
    }
    return this.props.children;
  }
}

export function Toasts() {
  const toasts = useLabLink((state) => state.toasts);
  const dismiss = useLabLink((state) => state.dismissToast);
  useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map((toast) => window.setTimeout(() => dismiss(toast.id), 4500));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [toasts, dismiss]);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(100%-2rem,22rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <button key={toast.id} type="button" onClick={() => dismiss(toast.id)} className="pointer-events-auto glass rounded-xl px-3 py-2 text-left text-sm text-ink shadow-lg">
          {toast.text}
        </button>
      ))}
    </div>
  );
}
