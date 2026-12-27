// a done or planned workout in a list, details are on its own page
import { CircleCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { countSets, date, dayKey } from "../lib/format";
import { Button } from "./ui";

export default function WorkoutCard({ workout: w, onComplete }) {
  const late = w.planned && dayKey(w.performed_at) < dayKey(new Date());
  return (
    <article className="card min-w-0">
      <Link to={`/workouts/${w.id}`} className="group block p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="truncate font-semibold group-hover:text-accent">{w.title}</h3>
          <span className="num shrink-0 text-sm text-accent">{countSets(w.total_sets)}</span>
        </div>
        <div className={`num mt-1 text-xs ${late ? "text-warn" : "text-muted"}`}>
          {w.planned && "Planned for "}
          {date(w.performed_at)}
        </div>
        <p className="mt-3 truncate text-sm text-muted">{w.exercises.map((e) => e.exercise_name).join(", ")}</p>
      </Link>
      {w.planned && onComplete && (
        <div className="px-5 pb-5">
          <Button icon={CircleCheck} className="w-full" onClick={() => onComplete(w)}>
            Complete
          </Button>
        </div>
      )}
    </article>
  );
}
