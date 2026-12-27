// overview: muscles worked, this week, training days
import { CalendarClock, Moon } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Avatar from "../components/Avatar";
import Body from "../components/Body";
import { Heatmap } from "../components/charts";
import { Card, CardHeader, ErrorNote } from "../components/ui";
import { countSets, dayKey, greeting, int, shortDate } from "../lib/format";
import { muscleName, sortMuscles, workLevels } from "../lib/muscles";
import { startOfWeek } from "../lib/reports";
import { useApi } from "../lib/useApi";
import { useSession } from "../lib/session";

const HEATMAP_WEEKS = 16;

// 8 sets, or: helped in 3 sets
const workText = ({ main, helper }) => (main || !helper ? countSets(main) : `helped in ${countSets(helper)}`);

function Muscles() {
  const { data } = useApi("/reports/muscles?days=7");
  const [active, setActive] = useState(null);
  const activity = data ?? {};
  const levels = useMemo(() => workLevels(data ?? {}), [data]);
  const info = active && activity[active];
  const worked = sortMuscles(Object.keys(activity).filter((id) => activity[id].main > 0)).sort((a, b) => activity[b].main - activity[a].main);
  const select = (id) => setActive(id === active ? null : id);

  return (
    <Card className="lg:col-span-5">
      <CardHeader title="Muscles worked" action={<span className="text-xs text-muted">Last 7 days</span>} />
      <Body levels={levels} active={active} onSelect={select} />
      <div className="num mt-4 text-center text-sm" aria-live="polite">
        {active ? (
          <>
            <span className="font-semibold">{muscleName(active)}</span>{" "}
            <span className="text-muted">{info ? `${workText(info)}, last on ${shortDate(info.last)}` : "not trained yet"}</span>
          </>
        ) : (
          <span className="text-muted">Tap a muscle to see its sets</span>
        )}
      </div>
      {worked.length > 0 && (
        <p className="num mt-2 text-center text-xs text-muted">
          Most sets:{" "}
          {worked
            .slice(0, 3)
            .map((id) => `${muscleName(id)} ${activity[id].main}`)
            .join(", ")}
        </p>
      )}
    </Card>
  );
}

// monday to sunday: done days are filled, planned days use the main color, rest days have a moon, a tap opens the day
function WeekStrip({ done, planned, rest }) {
  const monday = new Date(startOfWeek(new Date()));
  const doneDays = new Set(done.map((w) => dayKey(w.performed_at)));
  const plannedDays = new Set(planned.map((w) => dayKey(w.performed_at)));
  const today = dayKey(new Date());
  return (
    <div className="mt-5 grid grid-cols-7 gap-1.5">
      {Array.from({ length: 7 }, (_, i) => {
        const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
        const key = dayKey(day);
        const state = doneDays.has(key) ? "done" : plannedDays.has(key) ? "planned" : rest.includes(key) ? "rest" : "free";
        return (
          <Link
            key={key}
            to={`/day/${key}`}
            aria-label={`${day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${state === "rest" ? "rest day" : state}`}
            className={`num flex min-h-14 flex-col items-center justify-center rounded-xl text-sm ${
              { done: "bg-accent font-semibold text-accent-ink", planned: "bg-accent/15 text-accent", rest: "bg-white/[0.06] text-muted", free: "text-muted" }[state]
            }`}
          >
            <span className={`text-[10px] ${key === today ? "font-bold underline underline-offset-2" : ""}`}>
              {day.toLocaleDateString("en-GB", { weekday: "short" })}
            </span>
            {day.getDate()}
            {state === "rest" && <Moon size={11} className="mt-0.5" aria-hidden="true" />}
          </Link>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const { me } = useSession();
  const workouts = useApi("/workouts");
  const planned = useApi("/workouts/planned");
  const restDays = useApi("/rest-days");
  const navigate = useNavigate();

  const list = useMemo(() => workouts.data ?? [], [workouts.data]);

  const trainingDays = useMemo(() => {
    const now = new Date(startOfWeek(new Date()));
    const since = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (HEATMAP_WEEKS - 1) * 7);
    const recent = list.map((w) => new Date(w.performed_at)).filter((d) => d >= since && d <= new Date());
    return new Set(recent.map((d) => d.toDateString())).size;
  }, [list]);

  const thisWeek = useMemo(() => list.filter((w) => startOfWeek(w.performed_at) === startOfWeek(new Date())), [list]);
  const next = planned.data?.[0];

  const today = new Date();

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
      <header className="flex items-center justify-between gap-4 px-1 lg:col-span-12">
        <div className="min-w-0">
          <p className="text-sm text-muted">{today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 break-words text-2xl font-bold tracking-tight">
            {greeting(today)}, {me.username}
          </h1>
        </div>
        <Link to="/profile" aria-label="Open profile" className="shrink-0 rounded-full">
          <Avatar me={me} />
        </Link>
      </header>

      <Muscles />

      <div className="space-y-4 lg:col-span-7">
        <Card>
          <CardHeader title="This week" />
          <ErrorNote error={workouts.error} />
          {workouts.data && (
            <>
              <div className="num flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight">{int(thisWeek.length)}</span>
                <span className="text-sm text-accent">workout{thisWeek.length === 1 ? "" : "s"}</span>
                <span className="ml-auto text-sm text-muted">{countSets(thisWeek.reduce((sum, w) => sum + w.total_sets, 0))}</span>
              </div>
              <WeekStrip done={list} planned={planned.data ?? []} rest={restDays.data ?? []} />
              {next && (
                <Link to={`/workouts/${next.id}`} className="mt-3 flex min-h-11 items-center gap-2 text-sm">
                  <CalendarClock size={15} className="shrink-0 text-accent" />
                  <span className="min-w-0 flex-1 truncate">Next: {next.title}</span>
                  <span className="num shrink-0 text-xs text-muted">{shortDate(next.performed_at)}</span>
                </Link>
              )}
              {!list.length && !next && (
                <p className="mt-4 text-sm text-muted">
                  <Link to="/exercises" className="text-accent">
                    Choose your exercises
                  </Link>
                  , then{" "}
                  <Link to="/workouts" className="text-accent">
                    log or plan a workout
                  </Link>
                  .
                </p>
              )}
            </>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Training days"
            action={
              <span className="num text-xs text-muted">
                {trainingDays} in {HEATMAP_WEEKS} weeks
              </span>
            }
          />
          <Heatmap workouts={list} weeks={HEATMAP_WEEKS} format={countSets} onSelect={(day) => navigate(`/day/${day}`)} />
          <p className="mt-2 text-xs text-muted">Tap a day to open its workouts.</p>
        </Card>
      </div>
    </div>
  );
}
