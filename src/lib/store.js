// profile, exercises, workouts and body weight: the rules of the old workout service, on the device
import { db } from "./db";
import { dayKey } from "./format";
import { fromLibrary } from "./library";
import { countMuscles, isMuscle, sortMuscles } from "./muscles";
import { storeMedia } from "./media";
import { splitPictures, upgradeExercise, upgradeWorkout } from "./upgrade";
import { validColors } from "./theme";
import { ApiError, number, string, timestamp, tracking, url } from "./validation";

const MAX_EXERCISES = 30;
export const MAX_SETS = 20;
export const MAX_REPS = 1000;
export const MAX_SECONDS = 36000;
export const MAX_MINUTES = 1440;

const now = () => new Date().toISOString();

// profile

export const getProfile = async () => (await db.get("meta", "profile")) ?? null;

export async function saveProfile(data) {
  const current = await getProfile();
  const merged = { ...current, ...data };
  const profile = {
    key: "profile",
    username: string(merged, "username", "Username", { required: true, max: 30 }),
    bio: string(merged, "bio", "Bio", { max: 1000 }),
    image: merged.image || null,
    colors: validColors(merged.colors),
    height_cm: number(merged, "height_cm", "Height", { min: 51, max: 279 }),
    created_at: current?.created_at ?? now(),
    updated_at: now(),
  };
  await db.put("meta", profile);
  return profile;
}

// rest days, a list of local days like 2026-12-26; kept in meta, so it is part of every backup

export async function listRestDays() {
  const days = (await db.get("meta", "rest-days"))?.days;
  return Array.isArray(days) ? days.filter((day) => typeof day === "string") : [];
}

export async function saveRestDay({ day, rest }) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new ApiError(400, "This is not a valid day");
  const others = (await listRestDays()).filter((d) => d !== day);
  const days = rest ? [...others, day].sort() : others;
  await db.put("meta", { key: "rest-days", days });
  return days;
}

// exercises

const byName = (a, b) => a.name.localeCompare(b.name);

// a built-in exercise always shows what the library says now
function current(exercise) {
  const ready = exercise.library_name && fromLibrary(exercise.library_name);
  if (!ready) return exercise;
  const { name, muscles, helpers, tracking: type, bodyweight } = ready;
  return { ...exercise, name, muscles, helpers, tracking: type, bodyweight };
}

const allExercises = async () => (await db.all("exercises")).map(current);

export const listExercises = async () => (await allExercises()).sort(byName);

export async function getExercise(id) {
  const exercise = await db.get("exercises", id);
  if (!exercise) throw new ApiError(404, "Exercise not found");
  return current(exercise);
}

// only your own exercises can be changed, the built-in ones are complete
export async function saveExercise(id, data) {
  const before = id ? await getExercise(id) : null;
  if (before?.library_name) throw new ApiError(409, "Exercises from the library cannot be changed");
  const name = string(data, "name", "Name", { required: true, max: 120 });
  const taken = (await allExercises()).some((e) => e.id !== id && e.name.toLowerCase() === name.toLowerCase());
  if (taken) throw new ApiError(409, "An exercise with this name already exists");
  const muscles = sortMuscles((data.muscles ?? []).filter(isMuscle));
  if (!muscles.length) throw new ApiError(400, "Choose at least one main muscle");
  const exercise = {
    ...(id ? { id } : {}),
    name,
    muscles,
    helpers: sortMuscles((data.helpers ?? []).filter((m) => isMuscle(m) && !muscles.includes(m))),
    // set only for exercises added from the library
    library_name: data.guide ? fromLibrary(name)?.name ?? null : null,
    tracking: tracking(data.tracking),
    bodyweight: data.tracking !== "cardio" && Boolean(data.bodyweight),
    description: string(data, "description", "Description", { max: 5000 }),
    video_url: url(data, "video_url", "Video link"),
    created_at: before?.created_at ?? now(),
    updated_at: now(),
  };
  return { ...exercise, id: await db.putWithMedia("exercises", exercise, data.media) };
}

export async function deleteExercise(id) {
  await getExercise(id);
  const used = (await db.all("workouts")).some((w) => w.exercises.some((e) => e.exercise_id === id));
  if (used) throw new ApiError(409, "Exercise is used in existing workouts and cannot be deleted");
  await db.removeWithMedia("exercises", id);
}

// workouts
// every exercise in a workout keeps its own tracking and weight type, so changing the exercise later never changes old logs

function parseExercises(items, known, planned) {
  if (!Array.isArray(items) || !items.length) throw new ApiError(400, "Add at least one exercise");
  if (items.length > MAX_EXERCISES) throw new ApiError(400, `At most ${MAX_EXERCISES} exercises per workout`);
  return items.map((item) => {
    if (!known.has(item.exercise_id)) throw new ApiError(400, "Choose an exercise from the list");
    const base = { exercise_id: item.exercise_id, tracking: tracking(item.tracking), bodyweight: item.tracking !== "cardio" && Boolean(item.bodyweight) };
    // a plan holds only how many sets, the results are filled in when it is completed
    if (planned) {
      return { ...base, target_sets: number(item, "target_sets", "Planned sets", { required: true, min: 1, max: MAX_SETS, integer: true }), sets: [] };
    }
    if (!item.sets?.length) throw new ApiError(400, "Each exercise needs at least one set");
    if (item.sets.length > MAX_SETS) throw new ApiError(400, `At most ${MAX_SETS} sets per exercise`);
    const type = base.tracking;
    if (type === "cardio") {
      return {
        ...base,
        sets: item.sets.map((s) => ({
          reps: null,
          seconds: Math.round(number(s, "minutes", "Minutes", { required: true, min: 0.1, max: MAX_MINUTES }) * 60),
          distance_km: number(s, "distance_km", "Distance", { min: 0, max: 1000 }) || null,
          weight_kg: 0,
        })),
      };
    }
    return {
      ...base,
      sets: item.sets.map((s) => ({
        reps: type === "reps" ? number(s, "reps", "Reps", { required: true, min: 1, max: MAX_REPS, integer: true }) : null,
        seconds:
          type === "seconds" ? number(s, "seconds", "Seconds", { required: true, min: 1, max: MAX_SECONDS, integer: true }) : null,
        weight_kg: number(s, "weight_kg", "Weight", { min: 0, max: 999 }) ?? 0,
      })),
    };
  });
}

export const cardioTotals = (sets) => ({
  seconds: sets.reduce((sum, s) => sum + (s.seconds ?? 0), 0),
  distance_km: Math.round(sets.reduce((sum, s) => sum + (s.distance_km ?? 0), 0) * 100) / 100,
});

// adds exercise names, muscles and totals
// load_kg is the real weight of a set: for bodyweight exercises your weight on that day plus any extra weight
function present(workout, catalog) {
  const setsOf = (e) => (workout.planned ? e.target_sets : e.sets.length);
  const muscles = countMuscles(workout.exercises.map((e) => ({ exercise: catalog.get(e.exercise_id), sets: setsOf(e) })));
  return {
    ...workout,
    exercises: workout.exercises.map((e) => ({
      ...e,
      exercise_name: catalog.get(e.exercise_id)?.name ?? "Deleted exercise",
      sets: e.sets.map((s, i) => ({
        ...s,
        set_number: i + 1,
        load_kg: Math.round(((e.bodyweight ? workout.bodyweight_kg : 0) + s.weight_kg) * 100) / 100,
      })),
    })),
    muscles,
    total_seconds: workout.exercises.filter((e) => e.tracking === "seconds").reduce((sum, e) => sum + cardioTotals(e.sets).seconds, 0),
    cardio: cardioTotals(workout.exercises.filter((e) => e.tracking === "cardio").flatMap((e) => e.sets)),
    planned: Boolean(workout.planned),
    total_sets: workout.exercises.reduce((sum, e) => sum + setsOf(e), 0),
  };
}

const exerciseMap = async () => new Map((await allExercises()).map((e) => [e.id, e]));

// done workouts are newest first; planned: true gives the plans, soonest first, null gives both
export async function listWorkouts({ limit, offset = 0, planned = false } = {}) {
  const [stored, catalog] = await Promise.all([db.all("workouts"), exerciseMap()]);
  const items = stored.filter((w) => planned === null || Boolean(w.planned) === planned);
  items.sort((a, b) => b.performed_at.localeCompare(a.performed_at) || b.id - a.id);
  if (planned) items.reverse();
  return items.slice(offset, limit ? offset + limit : undefined).map((w) => present(w, catalog));
}

export async function getWorkout(id) {
  const workout = await db.get("workouts", id);
  if (!workout) throw new ApiError(404, "Workout not found");
  return present(workout, await exerciseMap());
}

export async function saveWorkout(id, data) {
  const current = id ? await getWorkout(id) : null;
  const planned = Boolean(data.planned);
  const workout = {
    ...(id ? { id } : {}),
    planned,
    title: string(data, "title", "Title", { required: true, max: 150 }),
    notes: string(data, "notes", "Notes", { max: 5000 }),
    performed_at: timestamp(data, "performed_at", "Date and time"),
    duration_min: number(data, "duration_min", "Duration", { min: 1, max: 1440, integer: true }),
    exercises: parseExercises(data.exercises, await exerciseMap(), planned),
    bodyweight_kg: null,
    created_at: current?.created_at ?? now(),
    updated_at: now(),
  };
  // the body weight is saved inside the workout, so gaining or losing weight later never changes it
  let newWeight = false;
  if (!planned && workout.exercises.some((e) => e.bodyweight)) {
    workout.bodyweight_kg = number(data, "bodyweight_kg", "Your body weight", { required: true, min: 20, max: 499 });
    const known = current?.bodyweight_kg ?? weightOn(await listWeights(), workout.performed_at);
    newWeight = workout.bodyweight_kg !== known;
  }
  const saved = await db.putWithMedia("workouts", workout, data.media);
  // a day with a workout is not a rest day any more
  const day = dayKey(workout.performed_at);
  if ((await listRestDays()).includes(day)) await saveRestDay({ day, rest: false });
  // a different weight typed in the workout is also a new measurement
  if (newWeight) await addWeight({ weight_kg: workout.bodyweight_kg, measured_at: workout.performed_at });
  return getWorkout(saved);
}

export const deleteWorkout = (id) => db.removeWithMedia("workouts", id);

// body weight

export const listWeights = async () =>
  (await db.all("weights")).sort((a, b) => a.measured_at.localeCompare(b.measured_at) || a.id - b.id);

// last measurement up to the end of that day
export function weightOn(entries, iso) {
  const day = new Date(iso);
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  return entries.findLast((e) => new Date(e.measured_at).getTime() < end)?.weight_kg ?? null;
}

export async function addWeight(data) {
  const entry = {
    weight_kg: number(data, "weight_kg", "Weight", { required: true, min: 20, max: 499 }),
    measured_at: timestamp(data, "measured_at", "Measured at"),
  };
  return { ...entry, id: await db.put("weights", entry) };
}

export const deleteWeight = (id) => db.remove("weights", id);

// backup

// the file: a marker, the length of the text part, the text part (JSON), then all photos and videos one after another
const MARK = "PEAKLIFT";
const START = MARK.length + 4;

export async function exportBackup() {
  const files = (await db.dumpMedia()).filter((row) => row.owner);
  const media = [];
  const bodies = [];
  for (const { id, ...row } of files) {
    const parts = (await db.parts(id)).map((p) => p.blob);
    media.push({ ...row, size: parts.reduce((sum, p) => sum + p.size, 0) });
    bodies.push(...parts);
  }
  const text = new Blob([JSON.stringify({ app: "peaklift", version: 4, exported_at: now(), data: await db.dump(), media })]);
  const length = new DataView(new ArrayBuffer(4));
  length.setUint32(0, text.size);
  return new Blob([MARK, length.buffer, text, ...bodies], { type: "application/octet-stream" });
}

const NOT_A_BACKUP = "This file is not a PeakLift backup";

// older backups are plain JSON
async function readBackup(file) {
  try {
    if ((await file.slice(0, MARK.length).text()) !== MARK) return { backup: JSON.parse(await file.text()), at: 0 };
    const length = new DataView(await file.slice(MARK.length, START).arrayBuffer()).getUint32(0);
    return { backup: JSON.parse(await file.slice(START, START + length).text()), at: START + length };
  } catch {
    throw new ApiError(400, NOT_A_BACKUP);
  }
}

export async function importBackup(file) {
  const { backup, at } = await readBackup(file);
  const data = backup?.data;
  const lists = ["meta", "exercises", "workouts", "weights"];
  const valid =
    backup?.app === "peaklift" &&
    [1, 2, 3, 4].includes(backup.version) &&
    lists.every((name) => Array.isArray(data?.[name])) &&
    data.meta.some((m) => m.key === "profile" && m.username) &&
    data.workouts.every((w) => Array.isArray(w.exercises));
  if (!valid) throw new ApiError(400, NOT_A_BACKUP);

  const { pictures, ...current } = splitPictures({ ...data, exercises: data.exercises.map(upgradeExercise), workouts: data.workouts.map(upgradeWorkout) });
  let next = at;
  const files = [
    ...pictures,
    ...(backup.media ?? []).map((row) => {
      next += row.size;
      return { ...row, blob: file.slice(next - row.size, next) };
    }),
  ];
  if (next > file.size) throw new ApiError(400, "This backup is not complete, part of the file is missing");
  // the files are copied in first, only then the old data is replaced
  const owners = new Map();
  try {
    for (const { owner, blob, ...row } of files) owners.set(await storeMedia(row, blob), owner);
    await db.restore(current, owners);
  } catch (err) {
    await db.removeUnsaved((row) => owners.has(row.id));
    throw err;
  }
}
