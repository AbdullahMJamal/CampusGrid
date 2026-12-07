"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { AuthShell } from "@/components/AuthShell";
import { Notice } from "@/components/ui";
import { useLabLink } from "@/data/store";
import { apiEnabled } from "@/lib/api";

export function RegisterPage() {
  const router = useRouter();
  const live = apiEnabled();
  const registerStudent = useLabLink((state) => state.registerStudent);
  const sessionUserId = useLabLink((state) => state.sessionUserId);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (sessionUserId) router.replace("/");
  }, [sessionUserId, router]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".signup-card",
        { x: 28, opacity: 0.92 },
        { x: 0, opacity: 1, duration: 0.65, ease: "power3.out", clearProps: "all" },
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <AuthShell
      headline="Create your student account."
      copy={
        live
          ? "Register, then submit a device MAC so staff can grant temporary lab or event internet access — without a trip to IT for every guest."
          : "Create a sample account, then register a device for temporary event access. This is not real campus authentication."
      }
    >
      <form
        className="signup-card glass-auth w-full max-w-md rounded-3xl p-6 sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          if (password !== confirm) {
            setError("Passwords do not match.");
            return;
          }
          setBusy(true);
          void (async () => {
            const message = await registerStudent({ name, email, studentId, password });
            setBusy(false);
            setError(message);
            if (!message) router.push(`/login?registered=1&email=${encodeURIComponent(email.trim().toLowerCase())}`);
          })();
        }}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--sage)]">Sign up</p>
        <h1 className="mt-2 font-display text-4xl text-white">Student account</h1>
        <p className="mt-2 text-sm text-[rgba(232,242,236,0.72)]">
          {live
            ? "Step 1 of 2: create your account. Step 2: sign in and register a device."
            : "Step 1 of 2: create a sample account. Step 2: sign in. Stored only in this browser — never reuse a real password."}
        </p>
        {!live && (
          <div className="mt-3">
            <Notice tone="info">Simulation only. Not affiliated with any university login system.</Notice>
          </div>
        )}

        <label className="label mt-6">Full name</label>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />

        <label className="label mt-4">{live ? "Email" : "Sample email"}</label>
        <input
          className="field"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          placeholder={live ? "you@university.edu" : "you@campusgrid.demo"}
        />

        <label className="label mt-4">{live ? "Student ID" : "Demo student ID"}</label>
        <input
          className="field"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          placeholder="NB2026…"
          autoComplete="off"
        />

        <label className="label mt-4">{live ? "Password" : "Throwaway password"}</label>
        <input
          className="field"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />

        <label className="label mt-4">Confirm password</label>
        <input
          className="field"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />

        {error && (
          <div className="mt-4">
            <Notice tone="err">{error}</Notice>
          </div>
        )}

        <button className="btn-primary mt-5 w-full" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </button>
        <p className="mt-4 text-center text-sm text-[rgba(232,242,236,0.72)]">
          Already have an account?{" "}
          <Link className="text-[var(--sage)]" href="/login">
            Sign in
          </Link>
          {" · "}
          <Link className="text-[var(--sage)]" href="/">
            Landing
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
