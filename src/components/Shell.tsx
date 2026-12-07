"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, AudioLines, Bell, Building2, CalendarDays, Gauge, Hexagon, Laptop, LogOut, Menu, Network, Radio, Settings, Shield, Users, X,
} from "lucide-react";
import { useLabLink, useMe } from "@/data/store";
import { roleLabel } from "@/lib/format";
import type { Role } from "@/types";
import { Toasts } from "@/components/ui";
import { TutorialGuide } from "@/components/TutorialGuide";

const NAV: { group: string; items: { to: string; label: string; icon: typeof Radio; roles: Role[]; end?: boolean }[] }[] = [
  {
    group: "Operate",
    items: [
      { to: "/", label: "Command", icon: Radio, roles: ["super_admin", "lab_incharge", "student"], end: true },
      { to: "/campus", label: "Smart campus", icon: Building2, roles: ["super_admin", "lab_incharge", "student"] },
      { to: "/topology", label: "Topology", icon: Network, roles: ["super_admin", "lab_incharge"] },
      { to: "/labs", label: "Laboratories", icon: Hexagon, roles: ["super_admin", "lab_incharge"] },
    ],
  },
  {
    group: "Access",
    items: [
      { to: "/devices", label: "Device registry", icon: Laptop, roles: ["super_admin", "lab_incharge", "student"] },
      { to: "/approvals", label: "Approvals", icon: Shield, roles: ["super_admin", "lab_incharge"] },
      { to: "/events", label: "Events", icon: CalendarDays, roles: ["super_admin", "lab_incharge", "student"] },
    ],
  },
  {
    group: "Assurance",
    items: [
      { to: "/live", label: "Live traffic", icon: AudioLines, roles: ["super_admin", "lab_incharge"] },
      { to: "/monitoring", label: "Monitoring", icon: Activity, roles: ["super_admin", "lab_incharge"] },
      { to: "/bandwidth", label: "Bandwidth", icon: Gauge, roles: ["super_admin", "lab_incharge"] },
      { to: "/security", label: "Security", icon: Shield, roles: ["super_admin", "lab_incharge"] },
      { to: "/reports", label: "Reports", icon: Activity, roles: ["super_admin", "lab_incharge"] },
    ],
  },
  {
    group: "System",
    items: [
      { to: "/users", label: "People", icon: Users, roles: ["super_admin"] },
      { to: "/settings", label: "Settings", icon: Settings, roles: ["super_admin", "lab_incharge", "student"] },
    ],
  },
];

const TITLES: Record<string, string> = {
  "/": "Command Center",
  "/campus": "Smart Campus",
  "/topology": "Network Topology",
  "/labs": "Laboratories",
  "/devices": "Device Registry",
  "/approvals": "Approvals",
  "/events": "Events",
  "/live": "Live Traffic",
  "/monitoring": "Monitoring",
  "/bandwidth": "Bandwidth",
  "/security": "Security Center",
  "/reports": "Reports",
  "/users": "People",
  "/settings": "Settings",
};

export function Shell({ children }: { children: React.ReactNode }) {
  const me = useMe();
  const logout = useLabLink((state) => state.logout);
  const alerts = useLabLink((state) => state.alerts);
  const ack = useLabLink((state) => state.ackAlert);
  const institution = useLabLink((state) => state.institution);
  const paused = useLabLink((state) => state.paused);
  const setPaused = useLabLink((state) => state.setPaused);
  const startGuide = useLabLink((state) => state.startGuide);
  const guideActive = useLabLink((state) => state.guideActive);
  const staffSim = me?.role === "super_admin" || me?.role === "lab_incharge";
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const openAlerts = alerts.filter((alert) => !alert.acknowledged).length;
  const title = TITLES[pathname] ?? (pathname.startsWith("/events/") ? "Event" : "CampusGrid");

  useEffect(() => {
    document.title = `${title} · CampusGrid`;
    setOpen(false);
  }, [title, pathname]);

  useEffect(() => {
    const timer = window.setInterval(() => useLabLink.getState().tick(), 2000);
    return () => window.clearInterval(timer);
  }, []);

  const visible = useMemo(() => NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => me && item.roles.includes(me.role)),
  })).filter((group) => group.items.length), [me]);

  return (
    <div className="app-canvas min-h-screen">
      <aside
        className={`sidebar-rail ${open ? "is-open" : ""}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div className="sidebar-shell border-r border-white/5">
          <div className="sidebar-brand">
            <div>
              <p className="font-display text-xl tracking-tight text-white">CampusGrid</p>
              <p className="mt-0.5 max-w-[180px] font-mono text-[9px] uppercase leading-snug tracking-[0.12em] text-[var(--sage)]" title={institution}>
                {institution}
              </p>
            </div>
            <button type="button" className="btn-ghost px-2 md:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={16} /></button>
          </div>
          <nav className="sidebar-nav space-y-5 px-4 pb-8 pt-1">
            {visible.map((group) => (
              <div key={group.group}>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[rgba(183,212,194,0.45)]">{group.group}</p>
                {group.items.map((item) => {
                  const isActive = item.end
                    ? pathname === item.to
                    : pathname === item.to || (item.to !== "/" && pathname.startsWith(`${item.to}/`));
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      className={`mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                        isActive
                          ? "bg-[var(--leaf)] text-white"
                          : "text-[rgba(232,242,236,0.72)] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <item.icon size={16} /> {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>
      </aside>
      <div className="min-w-0 md:pl-[240px]">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-[var(--line)] bg-white px-4 py-3">
          <button type="button" className="btn-ghost px-2 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={16} /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg text-ink">{title}</p>
            {staffSim ? (
              <button
                type="button"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--leaf)] hover:text-[var(--forest)]"
                onClick={() => setPaused(!paused)}
                title={paused ? "Resume simulation ticker" : "Pause simulation ticker"}
              >
                Simulation mode · {paused ? "paused" : "running"} · click to {paused ? "resume" : "pause"} · no physical APs
              </button>
            ) : (
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                Simulation mode · student desk · no campus controls
              </p>
            )}
          </div>
          <form className="hidden lg:block" onSubmit={(event) => { event.preventDefault(); router.push(`/devices?q=${encodeURIComponent(query)}`); }}>
            <input className="field w-56" placeholder="Search devices" value={query} onChange={(event) => setQuery(event.target.value)} />
          </form>
          <div className="relative">
            <button type="button" className="btn-ghost" onClick={() => setBell((value) => !value)}><Bell size={16} /> {openAlerts}</button>
            {bell && (
              <div className="glass absolute right-0 mt-2 w-80 rounded-2xl p-3 shadow-lg">
                {alerts.slice(0, 6).map((alert) => (
                  <button key={alert.id} type="button" className="mb-2 block w-full rounded-xl bg-[rgba(20,36,28,0.04)] p-2 text-left" onClick={() => ack(alert.id)}>
                    <p className="text-sm text-ink">{alert.title}</p>
                    <p className="text-xs text-muted">{alert.detail}</p>
                  </button>
                ))}
                <button type="button" className="text-xs text-[var(--leaf)]" onClick={() => { setBell(false); router.push("/security"); }}>Open security center</button>
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm text-ink">{me?.name}</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{me ? roleLabel(me.role) : ""}</p>
          </div>
          {!guideActive && (
            <button type="button" className="btn-ghost hidden sm:inline-flex" onClick={startGuide}>Tutorial</button>
          )}
          <button type="button" className="btn-ghost" onClick={() => { logout(); router.push("/"); }}><LogOut size={16} /> Sign out</button>
        </header>
        <main className="px-4 py-5 md:px-6">{children}</main>
      </div>
      <TutorialGuide />
      <Toasts />
    </div>
  );
}
