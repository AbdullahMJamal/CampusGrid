"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { Notice, Pill } from "@/components/ui";
import { useLabLink, useMe } from "@/data/store";
import { apiEnabled } from "@/lib/api";
import { roleLabel } from "@/lib/format";

export function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const live = apiEnabled();
  const me = useMe();
  const login = useLabLink((state) => state.login);
  const users = useLabLink((state) => state.users);
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const registered = params.get("registered") === "1";

  const createdAccounts = useMemo(
    () =>
      users
        .filter((user) => user.active && user.passDigest && !user.seedProfile && user.role === "student")
        .slice()
        .reverse(),
    [users],
  );

  useEffect(() => {
    if (me) router.replace("/");
  }, [me, router]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".login-card",
        { x: 28, opacity: 0.92 },
        { x: 0, opacity: 1, duration: 0.65, ease: "power3.out", clearProps: "all" },
      );
      gsap.fromTo(
        ".login-field",
        { y: 8, opacity: 0.85 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, delay: 0.12, ease: "power2.out", clearProps: "all" },
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <AuthShell
      headline="Sign in. Get approved. Get online."
      copy={
        live
          ? "Request temporary campus internet access for your device. Staff approve a timed session — no walk to IT for every guest."
          : "Sign in to request temporary event access. Outside guests and students register a device MAC; staff approve a timed session."
      }
    >
      <form
        className="login-card glass-auth w-full max-w-[440px] rounded-[30px] p-7 sm:p-8"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          void (async () => {
            const message = await login(email, password);
            setBusy(false);
            setError(message);
            if (!message) router.push("/");
          })();
        }}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--sage)]">Sign-in</p>
        <h2 className="mt-3 font-display text-[2.55rem] leading-none text-white">
          {live ? "Student ID" : "Campus access"}
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-[rgba(232,242,236,0.84)]">
          {live
            ? "Authenticate, then register your device MAC for lab or event internet access."
            : "Use a sample account from this browser, then register a device for temporary internet access."}
        </p>

        {registered && (
          <div className="mt-5">
            <Notice tone="ok">Account created. Sign in with the email and password you just chose.</Notice>
          </div>
        )}

        <div className="login-field mt-6">
          <label className="label">Email</label>
          <input
            className="field"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
        </div>

        <div className="login-field mt-4">
          <label className="label">Password</label>
          <div className="relative">
            <input
              className="field pr-11"
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[rgba(183,212,194,0.75)] transition hover:text-white"
              onClick={() => setShow((v) => !v)}
              aria-label="Show password"
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <Notice tone="err">{error}</Notice>
          </div>
        )}

        <button className="btn-primary mt-6 w-full py-3 text-[15px]" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-5 text-center text-[13px] leading-relaxed text-[rgba(232,242,236,0.72)]">
          New student?{" "}
          <Link
            className="font-medium text-[var(--sage)] underline decoration-[rgba(127,176,144,0.35)] underline-offset-4 hover:text-white"
            href="/signup"
          >
            Create an account
          </Link>
          {" · "}
          <Link
            className="font-medium text-[var(--sage)] underline decoration-[rgba(127,176,144,0.35)] underline-offset-4 hover:text-white"
            href="/"
          >
            Landing
          </Link>
        </p>

        {!live && createdAccounts.length > 0 && (
          <div className="mt-7 border-t border-white/10 pt-5">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[rgba(183,212,194,0.55)]">
              Student accounts on this device
            </p>
            <div className="max-h-48 space-y-2 overflow-auto pr-1">
              {createdAccounts.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  className="w-full rounded-2xl border border-white/10 bg-black/15 px-3.5 py-2.5 text-left transition hover:border-[rgba(127,176,144,0.5)] hover:bg-black/25"
                  onClick={() => {
                    setEmail(user.email);
                    setPassword("");
                    setError(null);
                  }}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">{user.name}</span>
                    <Pill>{roleLabel(user.role)}</Pill>
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] text-[rgba(183,212,194,0.7)]">{user.email}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
