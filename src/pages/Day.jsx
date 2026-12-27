// everything done or planned on one day, a day without workouts can be a rest day
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Moon, Plus } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Button, Empty, ErrorNote, IconButton } from "../components/ui";
import WorkoutCard from "../components/WorkoutCard";
import WorkoutDialog from "../components/WorkoutDialog";
import { api } from "../lib/api";
import { dayKey } from "../lib/format";
import { useApi } from "../lib/useApi";

export default function Day() {
  const { day } = useParams();
  const navigate = useNavigate();
  const { data, error } = useApi("/workouts/all");
  const restDays = useApi("/rest-days");
  const [dialog, setDialog] = useState(null);
  const [restError, setRestError] = useState(null);

  const [y, m, d] = day.split("-").map(Number);
  const current = new Date(y, m - 1, d);
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || dayKey(current) !== day) return <Navigate to="/" replace />;

  const today = dayKey(new Date());
  const move = (by) => navigate(`/day/${dayKey(new Date(y, m - 1, d + by))}`, { replace: true });
  const list = (data ?? []).filter((w) => dayKey(w.performed_at) === day);
  const free = data && restDays.data && !list.length;
  const rest = Boolean(free && restDays.data.includes(day));

  const setRest = async (value) => {
    try {
      restDays.setData(await api.put("/rest-days", { day, rest: value }));
      setRestError(null);
    } catch (err) {
      setRestError(err);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center justify-between gap-2">
        <IconButton icon={ChevronLeft} label="Previous day" onClick={() => move(-1)} />
        <div className="text-center">
          <h1 className="text-xl font-bold tracking-tight">{current.toLocaleDateString("en-GB", { weekday: "long" })}</h1>
          <p className="num text-sm text-muted">
            {current.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            {day === today && ", today"}
          </p>
        </div>
        <IconButton icon={ChevronRight} label="Next day" onClick={() => move(1)} />
      </div>
      <ErrorNote error={error || restDays.error || restError} />
      <div className="space-y-4">
        {list.map((w) => (
          <WorkoutCard key={w.id} workout={w} onComplete={(workout) => setDialog({ mode: "complete", workout })} />
        ))}
      </div>
      {rest && <Empty icon={Moon} title="Rest day">Logging or planning a workout here removes it.</Empty>}
      {free && !rest && <Empty icon={CalendarDays} title={day > today ? "Nothing planned" : "No workout on this day"} />}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {day <= today && (
          <Button icon={Plus} onClick={() => setDialog({ mode: "log", day })}>
            Log workout
          </Button>
        )}
        {day >= today && (
          <Button icon={CalendarPlus} onClick={() => setDialog({ mode: "plan", day })}>
            Plan workout
          </Button>
        )}
        {free && (
          <Button icon={Moon} variant={rest ? "subtle" : "ghost"} onClick={() => setRest(!rest)}>
            {rest ? "Remove rest day" : "Rest day"}
          </Button>
        )}
      </div>
      {dialog && <WorkoutDialog {...dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}
