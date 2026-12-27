// statistics, computed on the device from the workout log
import { cardioTotals, getExercise, listWeights, listWorkouts } from "./store";

const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);
const max = (items, value) => items.reduce((best, item) => Math.max(best, value(item)), 0);

const since = (days) => {
  const start = days ? Date.now() - Number(days) * 86400000 : -Infinity;
  return (iso) => new Date(iso).getTime() >= start;
};

export function startOfWeek(iso) {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}

// totals for the home page
export async function summary() {
  const workouts = await listWorkouts();
  const timed = workouts.filter((w) => w.duration_min);
  const sets = new Map();
  workouts.forEach((w) => w.exercises.forEach((e) => sets.set(e.exercise_id, (sets.get(e.exercise_id) ?? 0) + e.sets.length)));
  return {
    workouts_count: workouts.length,
    total_sets: sum(workouts, (w) => w.total_sets),
    average_duration_min: timed.length ? Math.round(sum(timed, (w) => w.duration_min) / timed.length) : null,
    main_exercise_id: [...sets].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}

// sets per muscle in the last days, and when each muscle was last trained
export async function muscleActivity({ days = 7 }) {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (Number(days) - 1)).getTime();
  const result = {};
  // newest first, so the first workout found for a muscle is its last one
  (await listWorkouts()).forEach((w) => {
    const recent = new Date(w.performed_at).getTime() >= start;
    Object.entries(w.muscles).forEach(([id, count]) => {
      result[id] ??= { main: 0, helper: 0, last: w.performed_at };
      if (recent) {
        result[id].main += count.main;
        result[id].helper += count.helper;
      }
    });
  });
  return result;
}

// reps, seconds and cardio are never mixed: one exercise logged in two ways has two separate histories
export async function exerciseProgress(id, { tracking: wanted, days }) {
  const exercise = await getExercise(id);
  const inside = since(days);
  const entries = (await listWorkouts())
    .filter((w) => inside(w.performed_at))
    .reverse()
    .flatMap((w) => w.exercises.filter((e) => e.exercise_id === id).map((e) => ({ ...e, workout_id: w.id, performed_at: w.performed_at })));
  const trackings = ["reps", "seconds", "cardio"].filter((t) => entries.some((e) => e.tracking === t));
  const tracking = trackings.includes(wanted) ? wanted : (entries.at(-1)?.tracking ?? exercise.tracking);

  const grouped = new Map();
  entries
    .filter((e) => e.tracking === tracking)
    .forEach((e) => {
      const session = grouped.get(e.workout_id) ?? { workout_id: e.workout_id, performed_at: e.performed_at, sets: [] };
      session.sets.push(...e.sets);
      grouped.set(e.workout_id, session);
    });
  const sessions = [...grouped.values()];

  // cardio is compared by the total of a session: distance when it was logged, otherwise time
  if (tracking === "cardio") {
    const totals = sessions.map((s) => ({ ...s, ...cardioTotals(s.sets) }));
    const metric = totals.some((s) => s.distance_km > 0) ? "distance" : "seconds";
    const points = totals
      .filter((s) => metric === "seconds" || s.distance_km > 0)
      .map((s) => ({ workout_id: s.workout_id, performed_at: s.performed_at, best: metric === "distance" ? s.distance_km : s.seconds }));
    return { exercise, trackings, tracking, metric, sessions: points, sessions_count: totals.length, record: max(points, (p) => p.best) };
  }

  // what counts as progress: longest hold, heaviest weight, or most reps when no weight was added to the body
  const weighted = sessions.some((s) => s.sets.some((x) => x.weight_kg > 0));
  const metric = tracking === "seconds" ? "seconds" : weighted ? "weight" : "reps";
  const best = { seconds: (s) => s.seconds, weight: (s) => s.load_kg, reps: (s) => s.reps }[metric];
  const points = sessions.map((s) => ({ workout_id: s.workout_id, performed_at: s.performed_at, best: max(s.sets, best) }));
  return { exercise, trackings, tracking, metric, sessions: points, sessions_count: points.length, record: max(points, (p) => p.best) };
}

export async function weightHistory({ days }) {
  const inside = since(days);
  const entries = (await listWeights()).filter((e) => inside(e.measured_at));
  const values = entries.map((e) => e.weight_kg);
  return {
    entries,
    entries_count: entries.length,
    current_weight_kg: values.at(-1) ?? null,
    change_kg: entries.length ? Math.round((values.at(-1) - values[0]) * 100) / 100 : null,
    min_weight_kg: entries.length ? Math.min(...values) : null,
    max_weight_kg: entries.length ? Math.max(...values) : null,
  };
}
