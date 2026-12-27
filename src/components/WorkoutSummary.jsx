// one workout at a glance: title, totals and muscles
import { useMemo } from "react";
import { cardioText, countSets, date, duration, int, kg } from "../lib/format";
import { sortMuscles, workLevels } from "../lib/muscles";
import Body from "./Body";
import { MuscleNames } from "./MusclePicker";

export const plannedText = (e) => (e.tracking === "cardio" ? (e.target_sets === 1 ? "cardio" : `${e.target_sets} rounds`) : countSets(e.target_sets));

function Total({ label, children }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="num mt-0.5 font-semibold">{children}</div>
    </div>
  );
}

export default function WorkoutSummary({ workout }) {
  const levels = useMemo(() => workLevels(workout.muscles), [workout.muscles]);
  const all = sortMuscles(Object.keys(workout.muscles));
  const muscles = all.filter((id) => workout.muscles[id].main > 0);
  const helpers = all.filter((id) => !muscles.includes(id));
  return (
    <article className="card p-5">
      <div className="num text-xs text-muted">
        {workout.planned && "Planned for "}
        {date(workout.performed_at)}
      </div>
      <h1 className="mt-1 break-words text-xl font-semibold tracking-tight">{workout.title}</h1>
      {workout.notes && <p className="mt-1 whitespace-pre-line break-words text-sm text-muted">{workout.notes}</p>}
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Total label="Sets">{int(workout.total_sets)}</Total>
        {!workout.planned && <Total label="Duration">{workout.duration_min ? `${workout.duration_min} min` : "-"}</Total>}
        {workout.bodyweight_kg && <Total label="Your weight then">{kg(workout.bodyweight_kg)} kg</Total>}
        {workout.cardio.seconds > 0 && <Total label="Cardio">{cardioText(workout.cardio)}</Total>}
        {workout.total_seconds > 0 && <Total label="Timed sets">{duration(workout.total_seconds)}</Total>}
      </div>
      {muscles.length > 0 && (
        <div className="mt-6 space-y-4">
          <Body levels={levels} />
          <MuscleNames muscles={muscles} helpers={helpers} />
        </div>
      )}
    </article>
  );
}
