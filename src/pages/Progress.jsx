// body weight and exercise progress over time
import { Plus, Scale, Trash2, TrendingUp } from "lucide-react";
import { useState } from "react";
import { AreaChart } from "../components/charts";
import { Choice, TrackingPicker } from "../components/Choice";
import { Button, Card, CardHeader, Confirm, Empty, ErrorNote, Field, IconButton, Input, PageHeader, Select, Stat } from "../components/ui";
import { api, query } from "../lib/api";
import { countSets, date, fromLocalInput, int, kg, METRICS, shortDate, toLocalInput } from "../lib/format";
import { useApi } from "../lib/useApi";

const RANGES = [
  { value: 30, label: "Month" },
  { value: 90, label: "3 months" },
  { value: 365, label: "Year" },
  { value: "", label: "All" },
];

function BodyWeight({ days }) {
  const { data, error, reload } = useApi(`/reports/weight${query({ days })}`);
  const [form, setForm] = useState({ weight_kg: "", measured_at: toLocalInput() });
  const [state, setState] = useState({ saving: false, error: null });
  const [removing, setRemoving] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setState({ saving: true, error: null });
    try {
      await api.post("/users/me/weights", { weight_kg: Number(form.weight_kg), measured_at: fromLocalInput(form.measured_at) });
      setForm({ weight_kg: "", measured_at: toLocalInput() });
      await reload();
      setState({ saving: false, error: null });
    } catch (err) {
      setState({ saving: false, error: err });
    }
  };

  const remove = async () => {
    try {
      await api.del(`/users/me/weights/${removing.id}`);
      await reload();
    } catch (err) {
      setState({ saving: false, error: err });
    }
    setRemoving(null);
  };

  return (
    <Card>
      <CardHeader title="Body weight" />
      {data?.entries_count > 0 && (
        <>
          <div className="num text-4xl font-bold tracking-tight">
            {kg(data.current_weight_kg)}
            <span className="ml-1 text-lg font-medium text-muted">kg</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <Stat label="Change" value={`${data.change_kg > 0 ? "+" : ""}${kg(data.change_kg)}`} unit="kg" />
            <Stat label="Lowest" value={kg(data.min_weight_kg)} unit="kg" />
            <Stat label="Highest" value={kg(data.max_weight_kg)} unit="kg" />
          </div>
          <div className="mt-5">
            <AreaChart
              points={data.entries.map((e) => ({ value: e.weight_kg, label: shortDate(e.measured_at), at: new Date(e.measured_at).getTime() }))}
              height={220}
              format={(v) => `${kg(v)} kg`}
            />
          </div>
        </>
      )}
      {data?.entries_count === 0 && <Empty icon={Scale} title="No entries in this period">Add your body weight below.</Empty>}
      <form onSubmit={submit} className="mt-6 grid items-end gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
        <Field label="New weight (kg)">
          <Input type="number" inputMode="decimal" required min={20} max={499} step="any" className="num" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
        </Field>
        <Field label="Measured at">
          <Input type="datetime-local" required value={form.measured_at} onChange={(e) => setForm({ ...form, measured_at: e.target.value })} />
        </Field>
        <Button type="submit" variant="primary" icon={Plus} loading={state.saving}>
          Add
        </Button>
      </form>
      <ErrorNote error={state.error || error} />
      {data?.entries_count > 0 && (
        <ul className="num mt-4 max-h-64 divide-y divide-line overflow-y-auto text-sm">
          {[...data.entries].reverse().map((e) => (
            <li key={e.id} className="flex items-center gap-2">
              <span className="flex-1 text-muted">{date(e.measured_at)}</span>
              <span>{kg(e.weight_kg)} kg</span>
              <IconButton icon={Trash2} label="Delete entry" onClick={() => setRemoving(e)} />
            </li>
          ))}
        </ul>
      )}
      {removing && (
        <Confirm title="Delete entry" action="Delete" onClose={() => setRemoving(null)} onConfirm={remove}>
          {kg(removing.weight_kg)} kg from {date(removing.measured_at)} will be deleted. Logged workouts keep the weight they were saved with.
        </Confirm>
      )}
    </Card>
  );
}

function ExerciseProgress({ days }) {
  const catalog = useApi("/exercises");
  const summary = useApi("/reports/summary");
  const [picked, setPicked] = useState({ exercise: "", tracking: "" });
  // starts on the exercise with the most sets
  const id = picked.exercise || summary.data?.main_exercise_id || "";
  const { data: p, error } = useApi(id ? `/reports/exercises/${id}${query({ days, tracking: picked.tracking })}` : null);
  const metric = p && METRICS[p.metric];

  return (
    <Card>
      <CardHeader title="Exercise progress" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select aria-label="Exercise" value={id} onChange={(e) => setPicked({ exercise: e.target.value, tracking: "" })}>
          <option value="">Choose exercise</option>
          {catalog.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        {id && p?.trackings.length > 1 && <TrackingPicker only={p.trackings} value={p.tracking} onChange={(tracking) => setPicked({ exercise: String(id), tracking })} />}
      </div>
      <ErrorNote error={error} />
      {id && p?.sessions_count === 0 && <Empty icon={TrendingUp} title={`No sessions with ${p.exercise.name} in this period`} />}
      {id && p?.sessions_count > 0 && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <Stat label="Best" value={metric.format(p.record)} />
            <Stat label="Sessions" value={int(p.sessions_count)} />
          </div>
          <div className="mb-2 mt-5 text-xs text-muted">{metric.best}</div>
          <AreaChart
            points={p.sessions.map((x) => ({ value: x.best, label: shortDate(x.performed_at), at: new Date(x.performed_at).getTime() }))}
            height={200}
            format={metric.format}
          />
        </>
      )}
    </Card>
  );
}

export default function Progress() {
  const [days, setDays] = useState(90);
  const { data: all } = useApi("/reports/summary");
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Progress" subtitle={all?.workouts_count ? `${int(all.workouts_count)} workout${all.workouts_count === 1 ? "" : "s"} and ${countSets(all.total_sets)} so far` : "How your numbers change over time"} />
      <Choice label="Period" options={RANGES} value={days} onChange={setDays} />
      <BodyWeight days={days} />
      <ExerciseProgress days={days} />
    </div>
  );
}
