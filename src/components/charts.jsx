// small svg charts in the app style: one accent series, thin marks, tooltip on hover or tap
import { dayKey } from "../lib/format";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const ACCENT = "var(--color-accent)";
const GRID = "rgba(255,255,255,0.06)";
const MUTED = "#94a3b8";

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

// stays inside the chart, also for points at the edges of a narrow screen
function Tooltip({ x, y, width, children }) {
  const ref = useRef(null);
  const [half, setHalf] = useState(0);
  useLayoutEffect(() => setHalf(ref.current.offsetWidth / 2), [children]);
  const left = Math.max(half, Math.min(width - half, x));
  return (
    <div
      ref={ref}
      className="num pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line bg-raised px-2.5 py-1.5 text-xs shadow-lg"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  );
}

function scale(values, height, pad) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.max(1, Math.abs(max) * 0.1);
  const lo = min - span * pad;
  const hi = max + span * pad;
  return (v) => height - ((v - lo) / (hi - lo)) * height;
}

// line with a soft area, used for body weight, max weight and the greeting sparkline
export function AreaChart({ points, height = 180, format = (v) => v, label = (p) => p.label, axis = true, sparkline = false }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  if (!points.length) return <div ref={ref} style={{ height }} />;

  const left = axis ? 62 : 6;
  const bottom = axis ? 22 : 4;
  const innerW = Math.max(10, width - left - 8);
  const innerH = height - bottom - 8;
  const y = scale(points.map((p) => p.value), innerH, sparkline ? 0.25 : 0.15);
  // points with a time are placed by date, so gaps between entries stay visible
  const from = points[0].at;
  const span = points.at(-1).at - from;
  const x = (i) => {
    if (points.length === 1) return left + innerW / 2;
    return left + (span > 0 ? (points[i].at - from) / span : i / (points.length - 1)) * innerW;
  };
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value) + 8}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${innerH + 8} L${x(0)},${innerH + 8} Z`;
  const ticks = axis ? [Math.min(...points.map((p) => p.value)), Math.max(...points.map((p) => p.value))] : [];
  // one line is enough when every value is the same
  const lines = [...new Set(ticks)];
  const gradientId = `area-${sparkline ? "s" : "c"}-${height}`;

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const target = e.clientX - rect.left;
    setHover(points.reduce((best, _, i) => (Math.abs(x(i) - target) < Math.abs(x(best) - target) ? i : best), 0));
  };

  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} onPointerDown={onMove} onPointerMove={onMove} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)} style={{ touchAction: "pan-y" }} role="img">
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={ACCENT} stopOpacity={sparkline ? 0.25 : 0.18} />
              <stop offset="100%" stopColor={ACCENT} stopOpacity="0" />
            </linearGradient>
          </defs>
          {lines.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - 8} y1={y(t) + 8} y2={y(t) + 8} stroke={GRID} />
              <text x={left - 8} y={y(t) + 12} textAnchor="end" fontSize="10" fill={MUTED} className="num">
                {format(t)}
              </text>
            </g>
          ))}
          {axis &&
            [0, points.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
              <text key={i} x={x(i)} y={height - 4} textAnchor={i ? "end" : "start"} fontSize="10" fill={MUTED}>
                {label(points[i])}
              </text>
            ))}
          <path d={area} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={8} y2={innerH + 8} stroke="rgba(255,255,255,0.15)" />
              <circle cx={x(hover)} cy={y(points[hover].value) + 8} r="5" fill={ACCENT} stroke="var(--color-card)" strokeWidth="2" />
            </g>
          )}
          {hover === null && !sparkline && (
            <circle cx={x(points.length - 1)} cy={y(points.at(-1).value) + 8} r="4" fill={ACCENT} stroke="var(--color-card)" strokeWidth="2" />
          )}
        </svg>
      )}
      {hover !== null && (
        <Tooltip width={width} x={x(hover)} y={y(points[hover].value) + 8}>
          <div className="text-muted">{label(points[hover])}</div>
          <div className="font-semibold text-ink">{format(points[hover].value)}</div>
        </Tooltip>
      )}
    </div>
  );
}

// calendar of training days like a github contribution graph: one column per week, one cell per day
// brighter cells mean more sets that day
const LEVELS = ["rgba(255,255,255,0.05)", "color-mix(in srgb, var(--color-accent) 30%, transparent)", "color-mix(in srgb, var(--color-accent) 50%, transparent)", "color-mix(in srgb, var(--color-accent) 75%, transparent)", ACCENT];
const DAY_NAMES = ["Mon", "", "Wed", "", "Fri", "", ""];

export function Heatmap({ workouts, weeks = 26, format = (v) => v, onSelect }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);

  const byDay = new Map();
  workouts.forEach((w) => {
    const key = dayKey(w.performed_at);
    const day = byDay.get(key) ?? { count: 0, sets: 0 };
    byDay.set(key, { count: day.count + 1, sets: day.sets + w.total_sets });
  });

  // last column is the current week, weeks start on monday
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - (weeks - 1) * 7);
  const max = Math.max(1, ...[...byDay.values()].map((d) => d.sets));
  const level = (sets) => (sets <= 0 ? 0 : Math.min(4, Math.ceil((sets / max) * 4)));

  const labelW = 30;
  const top = 18;
  const gap = 3;
  const cell = Math.max(8, Math.min(16, Math.floor((width - labelW) / weeks) - gap));
  const step = cell + gap;

  const cells = [];
  const months = [];
  for (let wk = 0; wk < weeks; wk += 1) {
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + wk * 7 + d);
      if (date > today) continue;
      const info = byDay.get(dayKey(date)) ?? { count: 0, sets: 0 };
      cells.push({ wk, d, date, ...info });
      if (date.getDate() <= 7 && d === 0) months.push({ wk, label: date.toLocaleDateString("en-GB", { month: "short" }) });
    }
  }
  const height = top + 7 * step;

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} role="img" onMouseLeave={() => setHover(null)}>
          {months.map((m) => (
            <text key={m.wk} x={labelW + m.wk * step} y={11} fontSize="10" fill={MUTED}>
              {m.label}
            </text>
          ))}
          {DAY_NAMES.map((name, d) =>
            name ? (
              <text key={name} x={0} y={top + d * step + cell - 2} fontSize="10" fill={MUTED}>
                {name}
              </text>
            ) : null,
          )}
          {cells.map((c) => (
            <rect
              key={`${c.wk}-${c.d}`}
              x={labelW + c.wk * step}
              y={top + c.d * step}
              width={cell}
              height={cell}
              rx={3}
              fill={LEVELS[level(c.sets)]}
              stroke={hover?.wk === c.wk && hover.d === c.d ? "#e2e8f0" : "none"}
              onMouseEnter={() => setHover(c)}
              onClick={() => onSelect(dayKey(c.date))}
              className="cursor-pointer"
            />
          ))}
        </svg>
      )}
      {hover && (
        <Tooltip width={width} x={labelW + hover.wk * step + cell / 2} y={top + hover.d * step + 4}>
          <div className="text-muted">{hover.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</div>
          <div className="font-semibold text-ink">
            {hover.count ? `${hover.count} workout${hover.count > 1 ? "s" : ""}, ${format(hover.sets)}` : "Rest day"}
          </div>
        </Tooltip>
      )}
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted">
        Less
        {LEVELS.map((color) => (
          <span key={color} className="size-2.5 rounded-[3px]" style={{ background: color }} />
        ))}
        More
      </div>
    </div>
  );
}
