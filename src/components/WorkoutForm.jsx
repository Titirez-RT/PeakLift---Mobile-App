// one form for everything about a workout, see MODES
// an unfinished workout is kept as a draft, android can close the app in the background at any time
import { ChevronRight, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api";
import { dropUnsaved } from "../lib/media";
import { dayKey, fromLocalInput, setsText, toLocalInput } from "../lib/format";
import { muscleName } from "../lib/muscles";
import { MAX_MINUTES, MAX_REPS, MAX_SECONDS, MAX_SETS, weightOn } from "../lib/store";
import { useApi } from "../lib/useApi";
import { Chip, LoadPicker, TrackingPicker } from "./Choice";
import ExercisePicker from "./ExercisePicker";
import MediaField from "./Media";
import { PlanBody, PlanGroups } from "./PlanMuscles";
import { Button, ErrorNote, Field, IconButton, Input, Spinner, TextArea } from "./ui";

export const MODES = {
  log: { title: "Log workout", save: "Log workout" },
  plan: { title: "Plan workout", save: "Save plan" },
  complete: { title: "Complete workout", save: "Complete workout" },
  edit: { title: "Edit workout", save: "Save changes" },
};

const TYPES = ["Push day", "Pull day", "Leg day", "Upper body", "Lower body", "Full body", "Core", "Skills", "Cardio"];

// only these two hold work done in the gym that is not saved yet
const draftKey = (mode, workout) => ({ log: "peaklift.draft", complete: `peaklift.draft.${workout?.id}` })[mode];

function readDraft(key) {
  try {
    return key ? JSON.parse(localStorage.getItem(key)) : null;
  } catch {
    return null;
  }
}

function writeDraft(key, form) {
  if (!key) return;
  try {
    if (form) localStorage.setItem(key, JSON.stringify(form));
    else localStorage.removeItem(key);
  } catch {
    // the draft is only a safety net
  }
}

// both values are kept in the form, so switching between reps and seconds loses nothing
const emptySet = () => ({ reps: 8, seconds: 30, weight_kg: 0, minutes: 30, distance_km: "" });
const emptyExercise = () => ({ exercise_id: "", tracking: "reps", bodyweight: false, target_sets: 3, sets: [emptySet()] });

function startTime(mode, workout, day) {
  const now = new Date();
  if (mode === "edit") return toLocalInput(workout.performed_at);
  // a plan for today or later is done now, an older one keeps its date
  if (mode === "complete") return dayKey(workout.performed_at) < dayKey(now) ? toLocalInput(workout.performed_at) : toLocalInput();
  if (mode === "plan") {
    if (workout) return toLocalInput(workout.performed_at);
    return `${day ?? dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))}T18:00`;
  }
  return day && day !== dayKey(now) ? `${day}T18:00` : toLocalInput();
}

function fromWorkout(mode, workout, template, day) {
  const source = workout ?? template;
  return {
    title: source?.title ?? "",
    performed_at: startTime(mode, workout, day),
    duration_min: workout?.duration_min ?? "",
    notes: source?.notes ?? "",
    // empty until typed, then it replaces the weight found in the log
    bodyweight_kg: workout?.bodyweight_kg ?? null,
    // photos and videos: undefined means unchanged
    media: undefined,
    exercises: source?.exercises.map((e) => ({
      exercise_id: e.exercise_id,
      tracking: e.tracking,
      bodyweight: e.bodyweight,
      target_sets: e.target_sets ?? e.sets.length,
      sets: e.sets.length
        ? e.sets.map((s) => ({
            ...emptySet(),
            weight_kg: s.weight_kg,
            ...(e.tracking === "reps" && { reps: s.reps }),
            ...(e.tracking === "seconds" && { seconds: s.seconds }),
            ...(e.tracking === "cardio" && { minutes: Math.round((s.seconds / 60) * 100) / 100, distance_km: s.distance_km ?? "" }),
          }))
        : Array.from({ length: e.target_sets ?? 1 }, emptySet),
    })) ?? [emptyExercise()],
  };
}

export default function WorkoutForm({ mode = "log", workout, template, day, onSaved, onCancel }) {
  const planning = mode === "plan";
  const draft = draftKey(mode, workout);
  const catalog = useApi("/exercises");
  const weights = useApi("/users/me/weights");
  const history = useApi(planning ? null : "/workouts");
  const [form, setForm] = useState(() => {
    const fresh = fromWorkout(mode, workout, template, day);
    const saved = readDraft(draft);
    return saved ? { ...saved, ...(day ? { performed_at: fresh.performed_at } : {}) } : fresh;
  });
  const initial = useRef(form);
  // { index, group }: which exercise is being chosen, and the muscle group it is for
  const [picking, setPicking] = useState(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setExercise = (i, change) =>
    setForm((f) => ({ ...f, exercises: f.exercises.map((e, idx) => (idx === i ? { ...e, ...change } : e)) }));
  const setSetValue = (i, j, key, value) =>
    setExercise(i, { sets: form.exercises[i].sets.map((s, idx) => (idx === j ? { ...s, [key]: value } : s)) });

  useEffect(() => {
    if (form !== initial.current) writeDraft(draft, form);
  }, [form, draft]);

  const cancel = () => {
    writeDraft(draft, null);
    dropUnsaved(form.media).catch(() => {});
    onCancel();
  };

  // a chosen exercise starts with its own tracking and weight type
  const pick = async (exercise) => {
    await catalog.reload();
    const cardio = exercise.tracking === "cardio" ? { target_sets: 1 } : {};
    const chosen = { exercise_id: exercise.id, tracking: exercise.tracking, bodyweight: exercise.bodyweight, ...cardio };
    setForm((f) => {
      const exercises = [...f.exercises];
      exercises[picking.index] = { ...(exercises[picking.index] ?? emptyExercise()), ...chosen };
      return { ...f, exercises };
    });
    setPicking(null);
  };

  // fills the first empty place, or adds a new one once an exercise is chosen
  const addFor = (group) => {
    const empty = form.exercises.findIndex((e) => !e.exercise_id);
    if (empty >= 0 || form.exercises.length < 30) setPicking({ index: empty < 0 ? form.exercises.length : empty, group });
  };

  const chosen = useMemo(
    () =>
      form.exercises.flatMap((e) => {
        const exercise = catalog.data?.find((c) => c.id === Number(e.exercise_id));
        return exercise ? [{ exercise, sets: Number(e.target_sets) }] : [];
      }),
    [form.exercises, catalog.data],
  );

  const usesBodyweight = !planning && form.exercises.some((ex) => ex.bodyweight && ex.tracking !== "cardio");
  const loggedWeight = form.performed_at ? weightOn(weights.data ?? [], form.performed_at) : null;
  const bodyweight = form.bodyweight_kg ?? loggedWeight ?? "";

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      title: form.title.trim(),
      planned: planning,
      performed_at: fromLocalInput(form.performed_at),
      notes: form.notes.trim() || null,
      duration_min: form.duration_min === "" ? null : Number(form.duration_min),
      bodyweight_kg: usesBodyweight && bodyweight !== "" ? Number(bodyweight) : null,
      media: planning ? undefined : form.media,
      exercises: form.exercises.map((ex) => ({
        exercise_id: Number(ex.exercise_id),
        tracking: ex.tracking,
        bodyweight: Boolean(ex.bodyweight),
        target_sets: Number(ex.target_sets),
        sets: ex.sets.map((s) =>
          ex.tracking === "cardio"
            ? { minutes: Number(s.minutes), distance_km: s.distance_km === "" ? null : Number(s.distance_km) }
            : { [ex.tracking]: Number(s[ex.tracking]), weight_kg: Number(s.weight_kg) },
        ),
      })),
    };
    try {
      const saved = workout ? await api.put(`/workouts/${workout.id}`, body) : await api.post("/workouts", body);
      writeDraft(draft, null);
      onSaved(saved);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  if (catalog.error) return <ErrorNote error={catalog.error} />;
  if (!catalog.data || !weights.data) return <Spinner />;

  // the result to beat: the newest earlier workout with this exercise, tracked the same way
  const lastTime = (ex) => {
    const before = fromLocalInput(form.performed_at || toLocalInput());
    const same = (e) => e.exercise_id === Number(ex.exercise_id) && e.tracking === ex.tracking;
    const last = history.data?.find((w) => w.id !== workout?.id && w.performed_at <= before && w.exercises.some(same));
    return last && setsText(last.exercises.find(same));
  };

  const exerciseOf = (id) => catalog.data.find((c) => c.id === Number(id));

  return (
    <>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label="Title">
              <Input required maxLength={150} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Push day" />
            </Field>
            {(planning || mode === "log") && (
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {TYPES.map((t) => (
                  <Chip key={t} selected={form.title === t} onClick={() => set("title", t)}>
                    {t}
                  </Chip>
                ))}
              </div>
            )}
          </div>
          <Field label="Date and time" className={`col-span-2 ${planning ? "" : "sm:col-span-1"}`}>
            <Input type="datetime-local" required value={form.performed_at} onChange={(e) => set("performed_at", e.target.value)} />
          </Field>
          {!planning && (
            <Field label="Duration (min)" className="col-span-2 sm:col-span-1">
              <Input type="number" inputMode="numeric" min={1} max={1440} className="num" value={form.duration_min} onChange={(e) => set("duration_min", e.target.value)} />
            </Field>
          )}
          <Field label="Notes" className="col-span-2">
            <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} maxLength={2000} />
          </Field>
        </div>

        {mode === "complete" && <p className="text-sm text-muted">Fill in what you did. Remove the exercises you skipped, or add more.</p>}

        {planning && <PlanGroups chosen={chosen} onAdd={addFor} disabled={form.exercises.length >= 30 && form.exercises.every((e) => e.exercise_id)} />}

        <div className="space-y-3">
          {form.exercises.map((ex, i) => {
            const exercise = exerciseOf(ex.exercise_id);
            const name = exercise?.name;
            const cardio = ex.tracking === "cardio";
            const last = lastTime(ex);
            const amount = cardio ? "minutes" : ex.tracking;
            const extra = cardio ? "distance_km" : "weight_kg";
            return (
              <div key={i} className="rounded-xl bg-white/[0.03] p-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={`Exercise ${i + 1}`}
                    onClick={() => setPicking({ index: i })}
                    className={`flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-1 text-left ${name ? "font-semibold" : "text-accent"}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{name ?? "Choose exercise"}</span>
                      {planning && exercise && <span className="block truncate text-xs font-normal text-muted">{exercise.muscles.map(muscleName).join(", ")}</span>}
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-muted" />
                  </button>
                  <IconButton
                    icon={Trash2}
                    label="Remove exercise"
                    type="button"
                    disabled={form.exercises.length === 1}
                    onClick={() => set("exercises", form.exercises.filter((_, idx) => idx !== i))}
                  />
                </div>
                {last && <p className="num px-1 text-xs text-muted">Last time: {last}</p>}
                {planning ? (
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm text-muted">{cardio ? "Planned rounds" : "Planned sets"}</span>
                    <div className="flex items-center gap-1">
                      <IconButton icon={Minus} label="Fewer sets" type="button" disabled={ex.target_sets <= 1} onClick={() => setExercise(i, { target_sets: ex.target_sets - 1 })} />
                      <span className="num w-6 text-center font-semibold" data-testid={`target-${i + 1}`}>{ex.target_sets}</span>
                      <IconButton icon={Plus} label="More sets" type="button" disabled={ex.target_sets >= MAX_SETS} onClick={() => setExercise(i, { target_sets: ex.target_sets + 1 })} />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={`mt-3 grid gap-2 ${cardio ? "" : "sm:grid-cols-2"}`}>
                      <TrackingPicker value={ex.tracking} onChange={(tracking) => setExercise(i, { tracking })} />
                      {!cardio && <LoadPicker value={ex.bodyweight} onChange={(value) => setExercise(i, { bodyweight: value })} />}
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="grid grid-cols-[2rem_1fr_1fr_2.75rem] gap-2 px-1 text-xs text-muted">
                        <span>{cardio ? "Rd" : "Set"}</span>
                        <span>{{ reps: "Reps", seconds: "Seconds", minutes: "Minutes" }[amount]}</span>
                        <span>{cardio ? "Distance (km)" : ex.bodyweight ? "Extra (kg)" : "Weight (kg)"}</span>
                        <span />
                      </div>
                      {ex.sets.map((s, j) => (
                        <div key={j} className="grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2">
                          <span className="num text-center text-sm text-muted">{j + 1}</span>
                          <Input
                            type="number"
                            inputMode={cardio ? "decimal" : "numeric"}
                            aria-label={`Set ${j + 1} ${amount}`}
                            min={cardio ? 0.1 : 1}
                            max={{ reps: MAX_REPS, seconds: MAX_SECONDS, minutes: MAX_MINUTES }[amount]}
                            step={cardio ? "any" : 1}
                            required
                            className="num"
                            value={s[amount]}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => setSetValue(i, j, amount, e.target.value)}
                          />
                          <Input
                            type="number"
                            inputMode="decimal"
                            aria-label={`Set ${j + 1} ${cardio ? "distance" : "weight"}`}
                            min={0}
                            max={999}
                            step="any"
                            className="num"
                            value={s[extra]}
                            placeholder={cardio ? "optional" : undefined}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => setSetValue(i, j, extra, e.target.value)}
                          />
                          <IconButton
                            icon={Minus}
                            label="Remove set"
                            type="button"
                            disabled={ex.sets.length === 1}
                            onClick={() => setExercise(i, { sets: ex.sets.filter((_, idx) => idx !== j) })}
                          />
                        </div>
                      ))}
                      <Button type="button" variant="subtle" icon={Plus} disabled={ex.sets.length >= MAX_SETS} onClick={() => setExercise(i, { sets: [...ex.sets, { ...ex.sets.at(-1) }] })}>
                        {cardio ? "Add round" : "Add set"}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
          <Button
            type="button"
            icon={Plus}
            className="w-full"
            disabled={form.exercises.length >= 30}
            onClick={() => {
              set("exercises", [...form.exercises, emptyExercise()]);
              setPicking({ index: form.exercises.length });
            }}
          >
            Add exercise
          </Button>
        </div>

        {planning && <PlanBody chosen={chosen} onAdd={addFor} />}

        {usesBodyweight && (
          <Field
            label="Your body weight (kg)"
            hint={mode === "edit" || loggedWeight ? "Saved with this workout. Change it if you weighed something else that day." : "Used for the bodyweight exercises and added to your weight history."}
          >
            <Input type="number" inputMode="decimal" required min={20} max={499} step="any" className="num" value={bodyweight} onChange={(e) => set("bodyweight_kg", e.target.value)} />
          </Field>
        )}

        {!planning && <MediaField owner={workout && `workout-${workout.id}`} ids={form.media} onChange={(media) => set("media", media)} onBusy={setAdding} />}

        <ErrorNote error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="subtle" onClick={cancel}>
            {mode === "log" ? "Discard" : "Cancel"}
          </Button>
          <Button type="submit" variant="primary" loading={saving} disabled={adding}>
            {MODES[mode].save}
          </Button>
        </div>
      </form>
      {picking !== null && <ExercisePicker mine={catalog.data} group={picking.group} onPick={pick} onClose={() => setPicking(null)} />}
    </>
  );
}
