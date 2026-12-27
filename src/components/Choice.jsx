// choices: options next to each other with exactly one chosen, and single chips
import { Dumbbell, HeartPulse, PersonStanding, Repeat, Timer } from "lucide-react";

export function Choice({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-xl bg-white/[0.06] p-1">
      {options.map(({ value: option, label: text, icon: Icon }) => (
        <button
          key={text}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-1 text-sm transition ${
            value === option ? "bg-accent/15 font-semibold text-accent" : "text-muted"
          }`}
        >
          {Icon && <Icon size={15} />} {text}
        </button>
      ))}
    </div>
  );
}

export function Chip({ selected, onClick, className = "", children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm transition ${selected ? "bg-accent/15 font-medium text-accent" : "bg-white/[0.06] text-muted"} ${className}`}
    >
      {children}
    </button>
  );
}

const TRACKING = [
  { value: "reps", label: "Reps", icon: Repeat },
  { value: "seconds", label: "Seconds", icon: Timer },
  { value: "cardio", label: "Cardio", icon: HeartPulse },
];
const LOAD = [
  { value: false, label: "Weights", icon: Dumbbell },
  { value: true, label: "Bodyweight", icon: PersonStanding },
];

export const TrackingPicker = ({ only, ...props }) => (
  <Choice label="Track in" options={only ? TRACKING.filter((t) => only.includes(t.value)) : TRACKING} {...props} />
);
export const LoadPicker = ({ value, ...props }) => <Choice label="Weight type" options={LOAD} value={Boolean(value)} {...props} />;
