// number and date helpers used across pages

const kgFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const intFormat = new Intl.NumberFormat("en-US");

export const kg = (value) => (value === null || value === undefined ? "-" : kgFormat.format(value));
export const int = (value) => (value === null || value === undefined ? "-" : intFormat.format(value));

export const date = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";

export const shortDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : "-";

// value for a datetime-local input, in local time
export function toLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// local calendar day, 2026-12-26
export const dayKey = (value) => toLocalInput(value).slice(0, 10);

export const fromLocalInput = (value) => new Date(value).toISOString();

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export const countSets = (n) => `${int(n)} set${n === 1 ? "" : "s"}`;

// 45 s, 1:30 min, 1 h 05 min
export function duration(seconds) {
  if (seconds === null || seconds === undefined) return "-";
  const pad = (n) => String(n).padStart(2, "0");
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600 && seconds % 60 === 0) return `${seconds / 60} min`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}:${pad(seconds % 60)} min`;
  return `${Math.floor(seconds / 3600)} h ${pad(Math.floor((seconds % 3600) / 60))} min`;
}

// 30 min, 5 km
export const cardioText = ({ seconds, distance_km }) => duration(seconds) + (distance_km ? `, ${kg(distance_km)} km` : "");

// 6:00 /km
export function pace({ seconds, distance_km }) {
  if (!distance_km) return "-";
  const perKm = Math.round(seconds / distance_km);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")} /km`;
}

// what was done in one exercise: 3 × 8 @ 84.5 kg, or 10, 8, 6 reps
export function setsText({ tracking, sets }) {
  if (tracking === "cardio") {
    const sum = (key) => sets.reduce((total, s) => total + (s[key] ?? 0), 0);
    return cardioText({ seconds: sum("seconds"), distance_km: Math.round(sum("distance_km") * 100) / 100 });
  }
  const amounts = sets.map((s) => (tracking === "seconds" ? duration(s.seconds) : s.reps));
  const same = amounts.every((a) => a === amounts[0]);
  const done = same ? `${sets.length} × ${amounts[0]}` : `${amounts.join(", ")}${tracking === "reps" ? " reps" : ""}`;
  const loads = sets.map((s) => s.load_kg);
  const most = Math.max(...loads);
  if (!most) return done;
  return `${done} @ ${loads.every((l) => l === most) ? "" : "up to "}${kg(most)} kg`;
}

// names and units for exercise progress, see reports.js
export const METRICS = {
  weight: { best: "Heaviest set per session", format: (v) => `${kg(v)} kg` },
  reps: { best: "Most reps in a set, per session", format: (v) => `${int(v)} reps` },
  seconds: { best: "Longest time per session", format: duration },
  distance: { best: "Distance per session", format: (v) => `${kg(v)} km` },
};
