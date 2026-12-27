// copies a planned workout to one or more other days, at the same time of day
import { useState } from "react";
import { api } from "../lib/api";
import { dayKey, fromLocalInput, toLocalInput } from "../lib/format";
import { startOfWeek } from "../lib/reports";
import { useApi } from "../lib/useApi";
import { Button, ErrorNote, Modal } from "./ui";

const WEEKS = 5;

export default function CopyPlan({ workout, onClose, onCopied }) {
  const { data: all, error: loadError } = useApi("/workouts/all");
  const [chosen, setChosen] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const today = dayKey(new Date());
  const own = dayKey(workout.performed_at);
  const time = toLocalInput(workout.performed_at).slice(11);
  const busy = new Set((all ?? []).map((w) => dayKey(w.performed_at)));
  const monday = new Date(startOfWeek(new Date()));
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));

  const toggle = (key) => setChosen(chosen.includes(key) ? chosen.filter((d) => d !== key) : [...chosen, key]);

  const save = async () => {
    setSaving(true);
    let left = [...chosen].sort();
    try {
      for (const day of [...left]) {
        await api.post("/workouts", { ...workout, planned: true, performed_at: fromLocalInput(`${day}T${time}`) });
        // a second try after an error must not copy the same day again
        left = left.filter((d) => d !== day);
      }
      onCopied();
    } catch (err) {
      setChosen(left);
      setError(err);
      setSaving(false);
    }
  };

  return (
    <Modal title="Copy to other days" onClose={onClose} full>
      <div className="space-y-4">
        <p className="text-sm text-muted">Choose one or more days. A dot means the day already has a workout.</p>
        <div className="num grid grid-cols-7 gap-1.5 text-center">
          {days.slice(0, 7).map((d) => (
            <span key={d.getDay()} className="text-[10px] text-muted">
              {d.toLocaleDateString("en-GB", { weekday: "short" })}
            </span>
          ))}
          {days.map((d, i) => {
            const key = dayKey(d);
            const selected = chosen.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                aria-label={d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
                disabled={key < today || key === own}
                onClick={() => toggle(key)}
                className={`relative flex min-h-12 flex-col items-center justify-center rounded-xl text-sm disabled:opacity-30 ${
                  selected ? "bg-accent font-semibold text-accent-ink" : "bg-white/[0.06]"
                }`}
              >
                {d.getDate()}
                {(i === 0 || d.getDate() === 1) && <span className="text-[10px]">{d.toLocaleDateString("en-GB", { month: "short" })}</span>}
                {busy.has(key) && <span className="absolute bottom-1 size-1 rounded-full bg-current" />}
              </button>
            );
          })}
        </div>
        <ErrorNote error={error || loadError} />
        <Button variant="primary" className="w-full" loading={saving} disabled={!chosen.length} onClick={save}>
          {chosen.length ? `Copy to ${chosen.length} day${chosen.length === 1 ? "" : "s"}` : "Choose a day"}
        </Button>
      </div>
    </Modal>
  );
}
