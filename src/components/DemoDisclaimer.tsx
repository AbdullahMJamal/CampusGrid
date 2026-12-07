/** Shared banner for public auth / join surfaces — keep university-portal mimicry flags down. */
export function DemoDisclaimer({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const dark = tone === "dark";
  return (
    <div
      className={
        dark
          ? "rounded-xl border border-[rgba(201,133,45,0.5)] bg-[rgba(201,133,45,0.16)] px-3 py-2.5"
          : "rounded-xl border border-[rgba(201,133,45,0.55)] bg-[rgba(201,133,45,0.14)] px-3 py-2.5"
      }
    >
      <p
        className={
          dark
            ? "font-mono text-[10px] uppercase tracking-[0.16em] text-[#f0d9a8]"
            : "font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--amber)]"
        }
      >
        Unofficial classroom simulator · not a real login
      </p>
      <p
        className={
          dark
            ? "mt-1 text-[12px] leading-snug text-[rgba(232,242,236,0.9)]"
            : "mt-1 text-[12px] leading-snug text-ink"
        }
      >
        CampusGrid is a browser-only practice app for hackathons and labs. It is <strong>not</strong> a university Wi‑Fi portal, captive portal, or official identity system. Any campus names in the demo are <strong>sample branding only</strong>. Use fictional details — never enter real passwords or personal data.
      </p>
    </div>
  );
}
