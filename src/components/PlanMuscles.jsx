// helps to build a plan: which muscle groups it covers already, tapping one adds an exercise for it
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { countSets } from "../lib/format";
import { inGroup } from "../lib/library";
import { countMuscles, groupOf, MUSCLE_GROUPS, sortMuscles, workLevels } from "../lib/muscles";
import Body from "./Body";
import { MuscleNames } from "./MusclePicker";

// chosen: [{ exercise, sets }]
export function PlanGroups({ chosen, onAdd, disabled }) {
  return (
    <section>
      <h3 className="mb-1.5 text-xs text-muted">Muscle groups, tap one to add an exercise</h3>
      <div className="grid grid-cols-2 gap-2">
        {MUSCLE_GROUPS.map(({ name }) => {
          const sets = chosen.filter((c) => inGroup(c.exercise, name)).reduce((sum, c) => sum + c.sets, 0);
          return (
            <button
              key={name}
              type="button"
              disabled={disabled}
              onClick={() => onAdd(name)}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left disabled:opacity-50 ${sets ? "bg-accent/15" : "bg-white/[0.06]"}`}
            >
              <span className="min-w-0">
                <span className={`block text-sm leading-tight ${sets ? "font-medium text-accent" : ""}`}>{name}</span>
                <span className="num block text-xs text-muted">{sets ? countSets(sets) : "Not in the plan"}</span>
              </span>
              <Plus size={16} className="shrink-0 text-muted" />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function PlanBody({ chosen, onAdd }) {
  const counts = useMemo(() => countMuscles(chosen), [chosen]);
  const levels = useMemo(() => workLevels(counts), [counts]);
  const all = sortMuscles(Object.keys(counts));
  if (!all.length) return null;
  const muscles = all.filter((id) => counts[id].main > 0);
  return (
    <section className="space-y-3">
      <h3 className="text-xs text-muted">Muscles in this plan, tap one to add an exercise</h3>
      <Body levels={levels} onSelect={(id) => id && onAdd(groupOf(id))} />
      <MuscleNames muscles={muscles} helpers={all.filter((id) => !muscles.includes(id))} />
    </section>
  );
}
