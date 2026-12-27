// one workout with all sets; a planned one can be completed, a done one can be planned again
import { ArrowLeft, CalendarPlus, CircleCheck, Copy, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import CopyPlan from "../components/CopyPlan";
import { MediaGrid } from "../components/Media";
import { Button, Card, CardHeader, Confirm, ErrorNote, Spinner } from "../components/ui";
import WorkoutDialog from "../components/WorkoutDialog";
import WorkoutSummary, { plannedText } from "../components/WorkoutSummary";
import { api } from "../lib/api";
import { duration, kg, pace } from "../lib/format";
import { useApi } from "../lib/useApi";

function CardioTable({ exercise: e }) {
  return (
    <table className="num mt-2 w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className="w-14 py-1 font-normal">Round</th>
          <th className="py-1 font-normal">Time</th>
          <th className="py-1 font-normal">Distance</th>
          <th className="py-1 font-normal">Pace</th>
        </tr>
      </thead>
      <tbody>
        {e.sets.map((s) => (
          <tr key={s.set_number} className="border-t border-line">
            <td className="py-2 text-muted">{s.set_number}</td>
            <td className="py-2">{duration(s.seconds)}</td>
            <td className="py-2">{s.distance_km ? `${kg(s.distance_km)} km` : "-"}</td>
            <td className="py-2">{pace(s)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SetTable({ exercise: e, bodyweight }) {
  if (e.tracking === "cardio") return <CardioTable exercise={e} />;
  return (
    <table className="num mt-2 w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className="w-14 py-1 font-normal">Set</th>
          <th className="w-20 py-1 font-normal">{e.tracking === "seconds" ? "Time" : "Reps"}</th>
          <th className="py-1 font-normal">Weight</th>
        </tr>
      </thead>
      <tbody>
        {e.sets.map((s) => (
          <tr key={s.set_number} className="border-t border-line">
            <td className="py-2 text-muted">{s.set_number}</td>
            <td className="py-2">{e.tracking === "seconds" ? duration(s.seconds) : s.reps}</td>
            <td className="py-2">
              {s.load_kg > 0 ? `${kg(s.load_kg)} kg` : "-"}
              {e.bodyweight && (
                <span className="ml-2 text-xs text-muted">{s.weight_kg > 0 ? `body ${kg(bodyweight)} + ${kg(s.weight_kg)}` : "bodyweight"}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: workout, loading, error, reload } = useApi(`/workouts/${id}`);
  const [dialog, setDialog] = useState(null);
  const [copying, setCopying] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [actionError, setActionError] = useState(null);

  if (loading && !workout) return <Spinner />;
  if (error) return <ErrorNote error={error} />;

  const remove = async () => {
    try {
      await api.del(`/workouts/${workout.id}`);
      navigate("/workouts", { replace: true });
    } catch (err) {
      setActionError(err);
      setConfirm(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="subtle" icon={ArrowLeft} onClick={() => navigate(-1)}>
          Back
        </Button>
        <div className="flex gap-2">
          <Button icon={Pencil} onClick={() => setDialog({ mode: workout.planned ? "plan" : "edit", workout, onSaved: reload })}>
            Edit
          </Button>
          <Button variant="danger" icon={Trash2} onClick={() => setConfirm(true)}>
            Delete
          </Button>
        </div>
      </div>
      <ErrorNote error={actionError} />

      {workout.planned ? (
        <div className="space-y-2">
          <Button variant="primary" icon={CircleCheck} className="w-full" onClick={() => setDialog({ mode: "complete", workout, onSaved: reload })}>
            Complete workout
          </Button>
          <Button icon={Copy} className="w-full" onClick={() => setCopying(true)}>
            Copy to other days
          </Button>
        </div>
      ) : (
        <Button icon={CalendarPlus} className="w-full" onClick={() => setDialog({ mode: "plan", template: workout })}>
          Plan this workout again
        </Button>
      )}

      <WorkoutSummary workout={workout} />
      <MediaGrid owner={`workout-${workout.id}`} version={workout.updated_at} />

      <Card>
        <CardHeader title={workout.planned ? "Planned exercises" : "Sets"} />
        <div className="space-y-4">
          {workout.exercises.map((e, i) => (
            <div key={i} className={workout.planned ? "flex justify-between gap-3 text-sm" : ""}>
              <div className="text-sm font-semibold">{e.exercise_name}</div>
              {workout.planned ? <span className="num shrink-0 text-muted">{plannedText(e)}</span> : <SetTable exercise={e} bodyweight={workout.bodyweight_kg} />}
            </div>
          ))}
        </div>
      </Card>

      {dialog && <WorkoutDialog {...dialog} onClose={() => setDialog(null)} />}
      {copying && <CopyPlan workout={workout} onClose={() => setCopying(false)} onCopied={() => navigate("/workouts")} />}
      {confirm && (
        <Confirm title="Delete workout" action="Delete" onClose={() => setConfirm(false)} onConfirm={remove}>
          {workout.title} will be deleted. This cannot be undone.
        </Confirm>
      )}
    </div>
  );
}
