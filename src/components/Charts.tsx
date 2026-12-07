"use client";

import { useId, useMemo } from "react";
import { motion } from "framer-motion";
import type { TrafficPoint } from "@/types";

function shade(hex: string, amount: number) {
  const raw = hex.replace("#", "");
  const num = Number.parseInt(raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function TrafficChart({
  points,
  detailed = false,
}: {
  points: TrafficPoint[];
  detailed?: boolean;
}) {
  const gradId = useId().replace(/:/g, "");
  const width = detailed ? 920 : 640;
  const height = detailed ? 320 : 180;
  const padL = detailed ? 44 : 0;
  const padB = detailed ? 28 : 12;
  const padT = detailed ? 16 : 12;
  const plotW = width - padL;
  const plotH = height - padB - (detailed ? 8 : 0);
  const max = Math.max(8, ...points.map((point) => point.down), ...points.map((point) => point.up));
  const maxClients = Math.max(1, ...points.map((point) => point.clients));
  const line = (key: "down" | "up" | "clients", scaleMax = max) => points.map((point, index) => {
    const x = padL + (points.length <= 1 ? 0 : (index / (points.length - 1)) * plotW);
    const value = key === "clients" ? point.clients : point[key];
    const y = padT + plotH - 4 - (value / scaleMax) * (plotH - padT);
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const area = points.length
    ? `${line("down")} L${width},${padT + plotH} L${padL},${padT + plotH} Z`
    : "";
  const latest = points[points.length - 1];

  return (
    <div>
      {detailed && latest && (
        <div className="mb-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.03)] px-3 py-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Download now</p>
            <p className="mt-1 font-display text-2xl text-[var(--leaf)]">{latest.down.toFixed(1)} Mbps</p>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.03)] px-3 py-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Upload now</p>
            <p className="mt-1 font-display text-2xl text-[var(--sage)]">{latest.up.toFixed(1)} Mbps</p>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.03)] px-3 py-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Active clients</p>
            <p className="mt-1 font-display text-2xl text-ink">{latest.clients}</p>
          </div>
        </div>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className={`w-full ${detailed ? "h-72 sm:h-80" : "h-44"}`}>
        <defs>
          <linearGradient id={`downFill-${gradId}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2d5a43" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2d5a43" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = padT + plotH - step * (plotH - padT);
          return (
            <g key={step}>
              <line x1={padL} x2={width} y1={y} y2={y} stroke="rgba(45,90,67,0.12)" />
              {detailed && (
                <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-[var(--muted)]" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                  {Math.round(max * step)}
                </text>
              )}
            </g>
          );
        })}
        {area && (
          <motion.path
            d={area}
            fill={`url(#downFill-${gradId})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          />
        )}
        <motion.path
          d={line("down")}
          fill="none"
          stroke="#2d5a43"
          strokeWidth={detailed ? 3 : 2.4}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
        <motion.path
          d={line("up")}
          fill="none"
          stroke="#7fb090"
          strokeWidth={detailed ? 2.6 : 2}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.12, ease: "easeOut" }}
        />
        {detailed && (
          <motion.path
            d={line("clients", maxClients)}
            fill="none"
            stroke="#c9852d"
            strokeWidth="2"
            strokeDasharray="5 4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.9 }}
            transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
          />
        )}
        {detailed && points.length > 1 && [0, 0.5, 1].map((step) => {
          const index = Math.min(points.length - 1, Math.round(step * (points.length - 1)));
          const x = padL + (index / (points.length - 1)) * plotW;
          const label = new Date(points[index].t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          return (
            <text key={step} x={x} y={height - 8} textAnchor="middle" className="fill-[var(--muted)]" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {label}
            </text>
          );
        })}
      </svg>
      {detailed && (
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Solid leaf download · sage upload · amber dashed clients · simulated ticker
        </p>
      )}
    </div>
  );
}

export function BarChart({ rows }: { rows: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="space-y-3">
      {rows.map((row, index) => (
        <div key={row.label}>
          <div className="mb-1 flex justify-between font-mono text-[11px] text-muted">
            <span>{row.label}</span>
            <span>{row.value.toFixed(0)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[rgba(20,36,28,0.06)]">
            <motion.div
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${shade(row.color ?? "#2d5a43", -18)}, ${row.color ?? "#2d5a43"})` }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (row.value / max) * 100)}%` }}
              transition={{ duration: 0.7, delay: index * 0.06, ease: "easeOut" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Isometric 3D column bars with rise animation. */
export function ColumnBarChart({ rows }: { rows: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  const depth = 14;
  const face = 28;
  const gap = 28;
  const chartH = 132;
  const baseY = 178;
  const width = Math.max(300, 48 + rows.length * (face + gap));

  if (!rows.length) return null;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} 220`} className="h-56 w-full min-w-[280px]" role="img" aria-label="3D bar chart">
        <defs>
          <linearGradient id="floorFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(45,90,67,0.08)" />
            <stop offset="100%" stopColor="rgba(45,90,67,0)" />
          </linearGradient>
        </defs>
        <ellipse cx={width / 2} cy={baseY + 6} rx={width * 0.42} ry="10" fill="url(#floorFade)" />
        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = baseY - step * chartH;
          return (
            <g key={step} opacity={0.55}>
              <line x1="28" x2={width - 12} y1={y} y2={y} stroke="rgba(45,90,67,0.12)" strokeDasharray="3 5" />
              <text x="6" y={y + 3} className="fill-[var(--muted)]" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                {Math.round(max * step)}
              </text>
            </g>
          );
        })}
        {rows.map((row, index) => {
          const color = row.color ?? "#2d6a4f";
          const h = Math.max(8, (row.value / Math.max(max, 1)) * chartH);
          const x = 44 + index * (face + gap);
          const y = baseY - h;
          const top = [
            `${x},${y}`,
            `${x + face},${y}`,
            `${x + face + depth},${y - depth * 0.55}`,
            `${x + depth},${y - depth * 0.55}`,
          ].join(" ");
          const side = [
            `${x + face},${y}`,
            `${x + face + depth},${y - depth * 0.55}`,
            `${x + face + depth},${baseY - depth * 0.55}`,
            `${x + face},${baseY}`,
          ].join(" ");
          const gradId = `barFace-${index}`;
          return (
            <motion.g
              key={row.label}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 * index, ease: "easeOut" }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={shade(color, 35)} />
                  <stop offset="55%" stopColor={color} />
                  <stop offset="100%" stopColor={shade(color, -20)} />
                </linearGradient>
              </defs>
              <polygon points={side} fill={shade(color, -28)} />
              <motion.rect
                x={x}
                width={face}
                rx="2"
                fill={`url(#${gradId})`}
                initial={{ y: baseY, height: 0 }}
                animate={{ y, height: h }}
                transition={{ duration: 0.75, delay: 0.08 * index, ease: "easeOut" }}
              />
              <polygon points={top} fill={shade(color, 42)} />
              <text
                x={x + face / 2 + depth / 3}
                y={y - depth * 0.55 - 8}
                textAnchor="middle"
                className="fill-[var(--ink)]"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                {row.value.toFixed(0)}
              </text>
              <text
                x={x + face / 2 + depth / 4}
                y={baseY + 22}
                textAnchor="middle"
                className="fill-[var(--muted)]"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {row.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

/** Perspective 3D donut with depth ring + pulse legend. */
export function PieChart({
  slices,
  compact = false,
}: {
  slices: { label: string; value: number; color: string }[];
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const total = slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0);
  const size = 220;
  const cx = size / 2;
  const cy = size / 2 - 4;
  const rx = 78;
  const ry = 48;
  const depth = 16;
  const innerRx = 34;
  const innerRy = 21;

  const arcs = useMemo(() => {
    if (total <= 0) return [];
    let angle = -Math.PI / 2;
    return slices
      .filter((slice) => slice.value > 0)
      .map((slice) => {
        const sweep = (slice.value / total) * Math.PI * 2;
        const start = angle;
        const end = angle + sweep;
        angle = end;
        const large = sweep > Math.PI ? 1 : 0;
        const ox = (a: number, rX: number) => cx + rX * Math.cos(a);
        const oy = (a: number, rY: number) => cy + rY * Math.sin(a);
        const top = [
          `M ${ox(start, rx)} ${oy(start, ry)}`,
          `A ${rx} ${ry} 0 ${large} 1 ${ox(end, rx)} ${oy(end, ry)}`,
          `L ${ox(end, innerRx)} ${oy(end, innerRy)}`,
          `A ${innerRx} ${innerRy} 0 ${large} 0 ${ox(start, innerRx)} ${oy(start, innerRy)}`,
          "Z",
        ].join(" ");
        const wall = [
          `M ${ox(start, rx)} ${oy(start, ry)}`,
          `A ${rx} ${ry} 0 ${large} 1 ${ox(end, rx)} ${oy(end, ry)}`,
          `L ${ox(end, rx)} ${oy(end, ry) + depth}`,
          `A ${rx} ${ry} 0 ${large} 0 ${ox(start, rx)} ${oy(start, ry) + depth}`,
          "Z",
        ].join(" ");
        return { ...slice, top, wall, pct: (slice.value / total) * 100, mid: start + sweep / 2 };
      });
  }, [slices, total, cx, cy, rx, ry, innerRx, innerRy, depth]);

  if (total <= 0) {
    return (
      <div className="flex h-48 items-center justify-center font-mono text-xs text-muted">No data yet</div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-4 ${compact ? "" : "sm:flex-row sm:items-center sm:gap-6"}`}>
      <motion.div
        className="relative shrink-0"
        style={{ perspective: 700 }}
        initial={{ opacity: 0, rotateX: 18, scale: 0.92 }}
        animate={{ opacity: 1, rotateX: 8, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <motion.svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-48 w-48 drop-shadow-md"
          role="img"
          aria-label="3D pie chart"
          animate={{ rotateZ: [0, 1.2, 0, -1.2, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "50% 50%" }}
        >
          <defs>
            <filter id={`soft-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="rgba(20,36,28,0.28)" />
            </filter>
            {arcs.map((arc, index) => (
              <linearGradient key={arc.label} id={`pie-${uid}-${index}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={shade(arc.color, 40)} />
                <stop offset="55%" stopColor={arc.color} />
                <stop offset="100%" stopColor={shade(arc.color, -25)} />
              </linearGradient>
            ))}
          </defs>
          <ellipse cx={cx} cy={cy + depth + 10} rx={rx * 0.92} ry={ry * 0.45} fill="rgba(20,36,28,0.12)" />
          {arcs.map((arc, index) => (
            <motion.path
              key={`${arc.label}-wall`}
              d={arc.wall}
              fill={shade(arc.color, -32)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.05 * index, duration: 0.4 }}
            />
          ))}
          {arcs.map((arc, index) => (
            <motion.path
              key={`${arc.label}-top`}
              d={arc.top}
              fill={`url(#pie-${uid}-${index})`}
              filter={`url(#soft-${uid})`}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.08 * index, duration: 0.55, ease: "easeOut" }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
            />
          ))}
          <ellipse cx={cx} cy={cy} rx={innerRx - 1} ry={innerRy - 1} fill="var(--surface)" />
          <text x={cx} y={cy - 2} textAnchor="middle" className="fill-[var(--ink)]" fontSize="20" fontFamily="Fraunces, serif" fontWeight="700">
            {total}
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle" className="fill-[var(--muted)]" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            TOTAL
          </text>
        </motion.svg>
      </motion.div>
      <ul className={`w-full space-y-2.5 ${compact ? "max-w-[220px]" : "max-w-xs"}`}>
        {arcs.map((arc, index) => (
          <motion.li
            key={arc.label}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.03)] px-3 py-2 text-sm"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12 + index * 0.07 }}
          >
            <span className="flex min-w-0 items-center gap-2">
              <motion.span
                className="h-2.5 w-2.5 shrink-0 rounded-full shadow-sm"
                style={{ background: arc.color }}
                animate={{ scale: [1, 1.25, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: index * 0.2 }}
              />
              <span className="truncate text-ink">{arc.label}</span>
            </span>
            <span className="font-mono text-[11px] text-muted whitespace-nowrap">
              {arc.value} · {arc.pct.toFixed(0)}%
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** Concentric 3D radial rings — distinct from pie slices and column bars. */
export function RadialSessionChart({ rows }: { rows: { label: string; value: number; color?: string }[] }) {
  const uid = useId().replace(/:/g, "");
  const max = Math.max(1, ...rows.map((row) => row.value));
  const size = 220;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const ringGap = 18;
  const baseR = 28;

  if (!rows.length) return null;

  const polar = (angle: number, radius: number) => ({
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle) * 0.62,
  });

  const ringPath = (radius: number, pct: number) => {
    const start = -Math.PI * 0.85;
    const sweep = Math.max(0.08, pct) * Math.PI * 1.7;
    const end = start + sweep;
    const large = sweep > Math.PI ? 1 : 0;
    const depth = 8;
    const outer = radius;
    const inner = radius - 11;
    const a = polar(start, outer);
    const b = polar(end, outer);
    const c = polar(end, inner);
    const d = polar(start, inner);
    const top = [
      `M ${a.x} ${a.y}`,
      `A ${outer} ${outer * 0.62} 0 ${large} 1 ${b.x} ${b.y}`,
      `L ${c.x} ${c.y}`,
      `A ${inner} ${inner * 0.62} 0 ${large} 0 ${d.x} ${d.y}`,
      "Z",
    ].join(" ");
    const wallA = polar(start, outer);
    const wallB = polar(end, outer);
    const wall = [
      `M ${wallA.x} ${wallA.y}`,
      `A ${outer} ${outer * 0.62} 0 ${large} 1 ${wallB.x} ${wallB.y}`,
      `L ${wallB.x} ${wallB.y + depth}`,
      `A ${outer} ${outer * 0.62} 0 ${large} 0 ${wallA.x} ${wallA.y + depth}`,
      "Z",
    ].join(" ");
    return { top, wall, pct };
  };

  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
      <motion.div
        className="relative shrink-0"
        style={{ perspective: 800 }}
        initial={{ opacity: 0, rotateX: 22, scale: 0.9 }}
        animate={{ opacity: 1, rotateX: 10, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="h-52 w-52 drop-shadow-md" role="img" aria-label="Radial session chart">
          <defs>
            <filter id={`glow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="rgba(20,36,28,0.28)" />
            </filter>
            {rows.map((row, index) => (
              <linearGradient key={row.label} id={`radial-${uid}-${index}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={shade(row.color ?? "#2d6a4f", 45)} />
                <stop offset="55%" stopColor={row.color ?? "#2d6a4f"} />
                <stop offset="100%" stopColor={shade(row.color ?? "#2d6a4f", -30)} />
              </linearGradient>
            ))}
          </defs>
          <ellipse cx={cx} cy={cy + 28} rx={92} ry={22} fill="rgba(20,36,28,0.1)" />
          {[...rows].reverse().map((row, revIndex) => {
            const index = rows.length - 1 - revIndex;
            const radius = baseR + (index + 1) * ringGap;
            const pct = row.value / max;
            const { top, wall } = ringPath(radius, pct);
            const track = ringPath(radius, 1);
            return (
              <g key={row.label}>
                <path d={track.top} fill="rgba(20,36,28,0.05)" />
                <motion.path
                  d={wall}
                  fill={shade(row.color ?? "#2d6a4f", -34)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.08 * index, duration: 0.4 }}
                />
                <motion.path
                  d={top}
                  fill={`url(#radial-${uid}-${index})`}
                  filter={`url(#glow-${uid})`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.12 * index, duration: 0.55 }}
                />
              </g>
            );
          })}
          <ellipse cx={cx} cy={cy} rx={18} ry={11} fill="var(--surface)" />
          <text x={cx} y={cy - 2} textAnchor="middle" className="fill-[var(--ink)]" fontSize="16" fontFamily="Fraunces, serif" fontWeight="700">
            {total}
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" className="fill-[var(--muted)]" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            LIVE
          </text>
        </svg>
      </motion.div>
      <ul className="w-full max-w-xs space-y-2.5">
        {rows.map((row, index) => (
          <motion.li
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[rgba(20,36,28,0.03)] px-3 py-2 text-sm"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + index * 0.08 }}
          >
            <span className="flex min-w-0 items-center gap-2">
              <motion.span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: row.color ?? "#2d6a4f" }}
                animate={{ boxShadow: ["0 0 0 0 rgba(45,106,79,0.35)", "0 0 0 6px rgba(45,106,79,0)", "0 0 0 0 rgba(45,106,79,0.35)"] }}
                transition={{ duration: 2.2, repeat: Infinity, delay: index * 0.25 }}
              />
              <span className="truncate text-ink">{row.label}</span>
            </span>
            <span className="font-mono text-[11px] text-muted whitespace-nowrap">
              {row.value} session{row.value === 1 ? "" : "s"}
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
