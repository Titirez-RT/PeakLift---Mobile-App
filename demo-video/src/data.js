// numbers on the screens, calculated from the sample log with the app's own code
import { countSets, setsText, shortDate } from "../../src/lib/format.js";
import { inGroup, LIBRARY } from "../../src/lib/library.js";
import { countMuscles, muscleName, sortMuscles, workLevels } from "../../src/lib/muscles.js";
import { BENCH, NOW, PLAN, WORKOUTS } from "./sample.js";

export { countSets, muscleName, PLAN };
export const exercise = (name) => LIBRARY.find((e) => e.name === name);
export const CHEST = LIBRARY.filter((e) => e.name !== BENCH && inGroup(e, "Chest")).slice(0, 8);

const DAY = 86400000;
const setCount = (list) => list.reduce((sum, w) => sum + w.exercises.reduce((n, e) => n + e.sets.length, 0), 0);
const recent = WORKOUTS.filter((w) => NOW - w.at < 7 * DAY);
const counts = countMuscles(recent.flatMap((w) => w.exercises.map((e) => ({ exercise: exercise(e.name), sets: e.sets.length }))));

export const levels = workLevels(counts);
// 8 sets, last on 11 Dec
export const workText = (id) => {
  const last = WORKOUTS.findLast((w) => w.exercises.some((e) => [...exercise(e.name).muscles, ...exercise(e.name).helpers].includes(id)));
  return `${countSets(counts[id].main)}, last on ${shortDate(last.at)}`;
};
export const mostSets = sortMuscles(Object.keys(counts))
  .filter((id) => counts[id].main > 0)
  .sort((a, b) => counts[b].main - counts[a].main)
  .slice(0, 3)
  .map((id) => `${muscleName(id)} ${counts[id].main}`)
  .join(", ");

// monday 7 to sunday 13 December
const thisWeek = WORKOUTS.filter((w) => w.at >= new Date(2026, 11, 7));
export const week = { count: thisWeek.length, sets: setCount(thisWeek), done: thisWeek.map((w) => w.at.getDate()) };

const lift = (workout, name) => workout.exercises.find((e) => e.name === name);
export const lastTime = (name) => {
  const last = WORKOUTS.slice(0, -1).findLast((w) => lift(w, name));
  return setsText({ tracking: "reps", sets: lift(last, name).sets.map((s) => ({ ...s, load_kg: s.weight_kg })) });
};
export const bench = WORKOUTS.filter((w) => lift(w, BENCH)).map((w) => ({ at: w.at.getTime(), label: shortDate(w.at), value: lift(w, BENCH).sets[0].weight_kg }));
export const gain = bench.at(-1).value - bench[0].value;
export const today = bench.at(-1).value;
