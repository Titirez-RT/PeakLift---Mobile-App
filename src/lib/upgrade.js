// brings data saved by older versions to the current shape
import { fromLibrary } from "./library";
import { currentMuscles, musclesFromOldGroup } from "./muscles";

// an exercise taken from the library and never changed becomes a built-in one, everything else stays yours
function isUntouched(exercise, ready) {
  const unchanged = Math.abs(new Date(exercise.updated_at) - new Date(exercise.created_at)) < 2000;
  const extras = exercise.description || exercise.image || exercise.video_url;
  return unchanged && !extras && ready.tracking === exercise.tracking && ready.bodyweight === exercise.bodyweight;
}

export function upgradeExercise({ muscle_group, ...old }) {
  if (old.helpers) return old;
  const exercise = { bodyweight: false, muscles: musclesFromOldGroup(muscle_group), ...old };
  const ready = fromLibrary(exercise.name);
  return {
    ...exercise,
    muscles: currentMuscles(exercise.muscles),
    helpers: [],
    library_name: ready && isUntouched(exercise, ready) ? ready.name : null,
  };
}

export function upgradeWorkout(workout) {
  return {
    bodyweight_kg: null,
    ...workout,
    exercises: workout.exercises.map((e) => ({ bodyweight: false, ...e })),
  };
}

export function blobFromDataUrl(url) {
  const [head, body] = url.split(",");
  return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type: head.slice(5).split(";")[0] });
}

// takes the single pictures older versions kept inside exercises and meta out into a list of files
export function splitPictures({ meta, exercises, ...rest }) {
  const pictures = [];
  const take = (owner, image, created_at) =>
    pictures.push({ owner, kind: "image", type: "image/jpeg", thumb: null, created_at: created_at ?? new Date().toISOString(), blob: blobFromDataUrl(image) });
  const isPhoto = (m) => /^photo-\d+$/.test(m.key);
  meta.filter(isPhoto).forEach((m) => take(`workout-${m.key.slice(6)}`, m.image));
  return {
    ...rest,
    meta: meta.filter((m) => !isPhoto(m)),
    exercises: exercises.map(({ image, ...e }) => {
      if (image) take(`exercise-${e.id}`, image, e.created_at);
      return e;
    }),
    pictures,
  };
}
