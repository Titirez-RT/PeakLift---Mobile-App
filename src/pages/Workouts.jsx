// planned workouts first, then everything that was done
import { CalendarPlus, Dumbbell, Plus } from "lucide-react";
import { useState } from "react";
import { Button, Empty, ErrorNote, PageHeader, Spinner } from "../components/ui";
import WorkoutCard from "../components/WorkoutCard";
import WorkoutDialog from "../components/WorkoutDialog";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";

const PAGE = 20;
const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

export default function Workouts() {
  const { data, loading, error, setData } = useApi(`/workouts?limit=${PAGE}`);
  const planned = useApi("/workouts/planned");
  const [dialog, setDialog] = useState(null);
  const [more, setMore] = useState({ loading: false, done: false });

  const loadMore = async () => {
    setMore({ loading: true, done: false });
    const next = await api.get(`/workouts?limit=${PAGE}&offset=${data.length}`);
    setData([...data, ...next]);
    setMore({ loading: false, done: next.length < PAGE });
  };

  return (
    <div>
      <PageHeader title="Workouts" subtitle="Plan ahead, or log what you did" />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:max-w-sm">
        <Button variant="primary" icon={Plus} onClick={() => setDialog({ mode: "log" })}>
          Log workout
        </Button>
        <Button icon={CalendarPlus} onClick={() => setDialog({ mode: "plan" })}>
          Plan workout
        </Button>
      </div>
      {loading && !data && <Spinner />}
      <ErrorNote error={error || planned.error} />

      {planned.data?.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">Planned</h2>
          <div className={GRID}>
            {planned.data.map((w) => (
              <WorkoutCard key={w.id} workout={w} onComplete={(workout) => setDialog({ mode: "complete", workout })} />
            ))}
          </div>
        </section>
      )}

      {planned.data?.length > 0 && data?.length > 0 && <h2 className="mb-3 text-sm font-semibold">Done</h2>}
      {data?.length === 0 && !planned.data?.length && (
        <Empty icon={Dumbbell} title="No workouts yet">
          Log a session you did, or plan the next one.
        </Empty>
      )}
      <div className={GRID}>
        {data?.map((w) => (
          <WorkoutCard key={w.id} workout={w} />
        ))}
      </div>
      {data?.length >= PAGE && !more.done && (
        <div className="mt-6 flex justify-center">
          <Button onClick={loadMore} loading={more.loading}>
            Load more
          </Button>
        </div>
      )}
      {dialog && <WorkoutDialog {...dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}
