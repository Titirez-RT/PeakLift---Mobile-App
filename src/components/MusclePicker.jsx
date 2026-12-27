// choose muscles on the body or from the list: first tap main, second tap helper, third tap off
import { useMemo, useState } from "react";
import { exerciseLevels, MUSCLE_GROUPS, muscleName, sortMuscles } from "../lib/muscles";
import Body from "./Body";
import { visibleOn } from "./BodyMap";
import { Chip } from "./Choice";

const names = (ids) => ids.map(muscleName).join(", ");

export function MuscleNames({ muscles, helpers = [] }) {
  return (
    <div className="text-center text-sm">
      <p className="font-medium text-accent">{names(muscles)}</p>
      {helpers.length > 0 && <p className="mt-0.5 text-xs text-muted">Helpers: {names(helpers)}</p>}
    </div>
  );
}

export default function MusclePicker({ muscles, helpers, onChange }) {
  const [side, setSide] = useState(() => (muscles.length && !muscles.some((id) => visibleOn("front", id)) ? "back" : "front"));

  const levels = useMemo(() => exerciseLevels({ muscles, helpers }), [muscles, helpers]);

  const tap = (id, onBody = false) => {
    if (muscles.includes(id)) {
      onChange({ muscles: muscles.filter((m) => m !== id), helpers: sortMuscles([...helpers, id]) });
    } else if (helpers.includes(id)) {
      onChange({ muscles, helpers: helpers.filter((m) => m !== id) });
    } else {
      // a muscle chosen in the list is shown on the body
      if (!onBody && !visibleOn(side, id)) setSide(side === "front" ? "back" : "front");
      onChange({ muscles: sortMuscles([...muscles, id]), helpers });
    }
  };

  return (
    <div className="space-y-3">
      <Body side={side} onTurn={setSide} levels={levels} onSelect={(id) => tap(id, true)} />
      {muscles.length + helpers.length > 0 && <MuscleNames muscles={muscles} helpers={helpers} />}
      {MUSCLE_GROUPS.map((group) => (
        <div key={group.name}>
          <div className="mb-1.5 text-xs text-muted">{group.name}</div>
          <div className="flex flex-wrap gap-2">
            {group.muscles.map(([id, name]) => (
              <Chip key={id} selected={muscles.includes(id)} className={helpers.includes(id) ? "!text-ink ring-1 ring-inset ring-accent/40" : ""} onClick={() => tap(id)}>
                {name}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
