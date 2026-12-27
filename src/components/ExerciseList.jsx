// parts shared by the exercises page and the picker inside a workout
import { Search } from "lucide-react";
import { LIBRARY } from "../lib/library";
import { muscleName } from "../lib/muscles";
import { Input } from "./ui";

export function SearchBox({ value, onChange }) {
  return (
    <div className="relative">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search exercises" aria-label="Search exercises" className="pl-9" />
    </div>
  );
}

// name with the main muscles below
export function ExerciseText({ exercise }) {
  return (
    <>
      <span className="block text-sm font-medium">{exercise.name}</span>
      <span className="block truncate text-xs text-muted">{exercise.muscles.map(muscleName).join(", ") || "No muscles chosen"}</span>
    </>
  );
}

// "pull ups" also finds "Pull-up"
const simple = (text) => text.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, " ").trim();

export function matches(exercise, text) {
  const name = simple(exercise.name);
  const squashed = name.replaceAll(" ", "");
  return simple(text)
    .split(" ")
    .every((word) => name.includes(word) || squashed.includes(word) || (word.length > 2 && squashed.includes(word.replace(/s$/, ""))));
}

const key = (name) => name.trim().toLowerCase();
export const sameName = (a, b) => key(a.name) === key(b.name);

// library exercises that are not in your own list yet
export function notAdded(mine) {
  const names = new Set(mine.map((e) => key(e.name)));
  return LIBRARY.filter((e) => !names.has(key(e.name)));
}
