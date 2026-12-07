"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronDown, Download, Share2 } from "lucide-react";
import { PortalBackdrop } from "@/components/PortalBackdrop";
import { DEMO_STAFF_DESKS } from "@/data/seed";
import { useLabLink } from "@/data/store";
import { apiEnabled } from "@/lib/api";
import { roleLabel, STAFF_DESK_UNLOCK } from "@/lib/format";

const HOW_IT_WORKS = [
  "Select a path and register your device MAC.",
  "Guests receive isolated VLAN access with a TTL timer.",
  "Students authenticate for campus lab network access.",
  "The 3D campus desk tracks sessions as they go live.",
];

export function LandingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const live = apiEnabled();
  const participants = useLabLink((s) => s.participants);
  const events = useLabLink((s) => s.events);
  const loginAsDemo = useLabLink((s) => s.loginAsDemo);
  const [selectedDesk, setSelectedDesk] = useState<string | null>(DEMO_STAFF_DESKS[0]?.userId ?? null);
  const [unlock, setUnlock] = useState("");
  const [deskError, setDeskError] = useState<string | null>(null);

  useEffect(() => {
    const desk = searchParams.get("desk");
    const code = searchParams.get("unlock");
    if (!desk || !code || live) return;
    const message = loginAsDemo(desk, code);
    if (!message) router.replace(searchParams.get("next") || "/");
  }, [searchParams, live, loginAsDemo, router]);

  const liveEvent = useMemo(
    () => events.find((event) => event.status === "live") ?? events.find((event) => event.status === "scheduled") ?? null,
    [events],
  );

  const activeSessions = useMemo(() => {
    const rows = participants.filter((part) => part.status === "approved" || part.status === "registered").slice(0, 2);
    if (rows.length) return rows;
    return [
      {
        id: "preview-guest",
        name: "team-campusgrid",
        email: "guest@campusgrid.local",
        status: "approved" as const,
      },
    ];
  }, [participants]);

  return (
    <PortalBackdrop>
      <div className="relative mx-auto flex min-h-screen max-w-[1440px] flex-col justify-end gap-8 px-5 pb-10 pt-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-10 lg:pb-12 lg:pt-10">
        <div className="absolute right-5 top-6 z-20 flex gap-2 lg:right-10">
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/25 text-white/90 backdrop-blur-md transition hover:bg-black/40"
            aria-label="Share"
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href);
            }}
          >
            <Share2 size={16} />
          </button>
          <a
            href="/portal-hero.jpg?v=campus-clean1"
            download="campusgrid-portal.jpg"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/25 text-white/90 backdrop-blur-md transition hover:bg-black/40"
            aria-label="Download visual"
          >
            <Download size={16} />
          </a>
        </div>

        <motion.section
          className="relative z-10 max-w-xl flex-1 pb-2 lg:pb-4"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[rgba(232,242,236,0.82)]">
            CampusGrid · temporary campus internet
          </p>
          <h1 className="mt-4 font-display text-[2.8rem] leading-[0.98] text-white sm:text-[3.4rem] lg:text-[3.75rem]">
            Sign up. Get approved. Get online.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[rgba(232,242,236,0.84)]">
            CampusGrid is the campus desk for short-lived lab and event access — register a guest pass or
            authenticate with your student ID, then watch approvals land on the 3D operations map.
          </p>
        </motion.section>

        <motion.aside
          id="portal-panel"
          className="glass-dark relative z-10 flex w-full max-w-md flex-col rounded-[28px] p-5 sm:p-6 lg:max-h-[min(68vh,620px)] lg:overflow-y-auto lg:self-end"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--sage)]">CampusGrid</p>
          <h2 className="mt-3 font-display text-[2.05rem] leading-[1.05] text-white sm:text-[2.35rem]">
            {liveEvent?.name ?? "Guest access portal"}
          </h2>
          <p className="mt-1 text-[1.05rem] font-medium text-[var(--sage)]">Onboarding desk</p>
          <p className="mt-3 text-sm leading-relaxed text-[rgba(232,242,236,0.78)]">
            Temporary internet access for campus events and lab Wi‑Fi sessions. Choose your path below.
          </p>

          <div className="mt-6 grid gap-3">
            <Link
              href={liveEvent ? `/join/${liveEvent.id}` : "/signup"}
              className="block rounded-2xl bg-[rgba(20,48,36,0.95)] px-4 py-3.5 transition hover:bg-[rgba(28,62,46,0.98)]"
            >
              <span className="block text-sm font-semibold text-white">External guest pass</span>
              <span className="mt-1 block text-[12px] leading-snug text-[rgba(183,212,194,0.85)]">
                Register for guest VLAN access with your team details
              </span>
            </Link>
            <Link
              href="/login"
              className="block rounded-2xl bg-[rgba(20,48,36,0.95)] px-4 py-3.5 transition hover:bg-[rgba(28,62,46,0.98)]"
            >
              <span className="block text-sm font-semibold text-white">Student ID sign-in</span>
              <span className="mt-1 block text-[12px] leading-snug text-[rgba(183,212,194,0.85)]">
                Authenticate with your student login credentials
              </span>
            </Link>
          </div>

          <div className="mt-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--sage)]">How it works</p>
            <div className="mt-2 space-y-2">
              {HOW_IT_WORKS.map((line) => (
                <p
                  key={line}
                  className="rounded-xl border border-white/15 bg-black/15 px-3.5 py-2.5 text-[13px] text-[rgba(232,242,236,0.9)]"
                >
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[rgba(183,212,194,0.6)]">
              Sessions active
            </p>
            <div className="mt-2 space-y-2">
              {activeSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-black/20 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{session.name}</p>
                    <p className="truncate font-mono text-[11px] text-[rgba(183,212,194,0.7)]">{session.email}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <span className="rounded-full bg-[var(--leaf)] px-2.5 py-1 font-mono text-[9px] uppercase tracking-wide text-white">
                      Live
                    </span>
                    <span className="rounded-full border border-[rgba(127,176,144,0.55)] px-2.5 py-1 font-mono text-[9px] uppercase tracking-wide text-[var(--sage)]">
                      Guest
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {!live && (
            <details className="mt-8 border-t border-white/10 pt-5">
              <summary className="cursor-pointer list-none font-mono text-[10px] uppercase tracking-[0.18em] text-[rgba(183,212,194,0.55)] marker:content-none [&::-webkit-details-marker]:hidden">
                Demo staff desks <span className="text-[rgba(183,212,194,0.35)]">(operators)</span>
              </summary>
              <div className="mt-3 space-y-2">
                {DEMO_STAFF_DESKS.map((desk) => (
                  <button
                    key={desk.userId}
                    type="button"
                    className={`block w-full rounded-xl border px-3 py-2 text-left transition ${
                      selectedDesk === desk.userId
                        ? "border-[rgba(127,176,144,0.85)] bg-black/30"
                        : "border-[rgba(127,176,144,0.35)] bg-black/20 hover:border-[rgba(127,176,144,0.65)]"
                    }`}
                    onClick={() => {
                      setSelectedDesk(desk.userId);
                      setDeskError(null);
                    }}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm text-white">{desk.name}</span>
                      <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--sage)]">
                        {roleLabel(desk.role)}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--sage)]">Simulation desk · select then unlock</span>
                  </button>
                ))}
                <label className="mt-3 block font-mono text-[10px] uppercase tracking-[0.16em] text-[rgba(183,212,194,0.7)]">
                  Simulation unlock
                </label>
                <input
                  className="field mt-1"
                  value={unlock}
                  onChange={(event) => setUnlock(event.target.value)}
                  placeholder={`Type ${STAFF_DESK_UNLOCK}`}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="mt-2 w-full rounded-xl bg-[var(--leaf)] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#254c39]"
                  onClick={() => {
                    if (!selectedDesk) {
                      setDeskError("Select a demo staff desk first.");
                      return;
                    }
                    const message = loginAsDemo(selectedDesk, unlock);
                    setDeskError(message);
                    if (!message) router.push("/");
                  }}
                >
                  Unlock selected desk
                </button>
                {deskError && <p className="mt-2 text-[12px] text-[#f0b4bb]">{deskError}</p>}
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-[12px] text-[rgba(183,212,194,0.75)]">
                <Link className="text-[var(--sage)] underline-offset-2 hover:underline" href="/signup">
                  Create student account
                </Link>
                <span>·</span>
                <Link className="text-[var(--sage)] underline-offset-2 hover:underline" href="/login">
                  Student sign-in
                </Link>
              </div>
            </details>
          )}

          {live && (
            <p className="mt-6 text-center text-[12px] text-[rgba(183,212,194,0.7)]">
              Operators:{" "}
              <Link className="text-[var(--sage)] underline-offset-2 hover:underline" href="/login">
                sign in with your admin account
              </Link>
            </p>
          )}
        </motion.aside>

        <a
          href="#portal-panel"
          className="absolute bottom-5 left-1/2 z-20 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full border border-white/25 bg-black/30 text-white/90 backdrop-blur-md transition hover:bg-black/45 lg:hidden"
          aria-label="Scroll to portal"
        >
          <ChevronDown size={18} />
        </a>
      </div>
    </PortalBackdrop>
  );
}
