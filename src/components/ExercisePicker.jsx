// full screen search inside a workout: your exercises first, then the library, or a new one
import { Library, Plus } from "lucide-react";
import { useState } from "react";
import { api } from "../lib/api";
import { AREAS, inArea, inGroup } from "../lib/library";
import { MUSCLE_GROUPS } from "../lib/muscles";
import ExerciseForm from "./ExerciseForm";
import { ExerciseText, matches, notAdded } from "./ExerciseList";
import SearchAndFilter from "./Filter";
import { Button, Empty, ErrorNote, Modal } from "./ui";

const FILTERS = [{ value: "mine", label: "My exercises" }, ...AREAS.map((a) => ({ value: a, label: a }))];
const GROUPS = MUSCLE_GROUPS.map(({ name }) => ({ value: name, label: name }));

function Row({ exercise, onClick }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:text-accent">
        <span className="min-w-0 flex-1">
          <ExerciseText exercise={exercise} />
        </span>
      </button>
    </li>
  );
}

export default function ExercisePicker({ mine, group: firstGroup = "", onPick, onClose }) {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("");
  const [group, setGroup] = useState(firstGroup);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const own = mine.filter((e) => (filter === "mine" || inArea(e, filter)) && inGroup(e, group) && matches(e, text));
  const library = filter === "mine" ? [] : notAdded(mine).filter((e) => inArea(e, filter) && inGroup(e, group) && matches(e, text));

  const pickFromLibrary = async (exercise) => {
    try {
      onPick(await api.post("/exercises", exercise));
    } catch (err) {
      setError(err);
    }
  };

  if (creating) {
    return (
      <Modal title="New exercise" onClose={() => setCreating(false)} full>
        <ExerciseForm initialName={text.trim()} onCancel={() => setCreating(false)} onSaved={onPick} />
      </Modal>
    );
  }

  return (
    <Modal title="Choose exercise" onClose={onClose} full>
      <div className="space-y-3">
        <SearchAndFilter
          text={text}
          onText={setText}
          count={own.length + library.length}
          sections={[
            { title: "Show", options: FILTERS, value: filter, onChange: setFilter },
            { title: "Muscle group", options: GROUPS, value: group, onChange: setGroup },
          ]}
        />
        <Button variant="subtle" icon={Plus} className="-ml-2 !px-2 !text-accent" onClick={() => setCreating(true)}>
          Create a new exercise
        </Button>
        <ErrorNote error={error} />
        {own.length > 0 && (
          <section>
            <h3 className="mt-4 text-xs text-muted">My exercises</h3>
            <ul className="divide-y divide-line">
              {own.map((e) => (
                <Row key={e.id} exercise={e} onClick={() => onPick(e)} />
              ))}
            </ul>
          </section>
        )}
        {library.length > 0 && (
          <section>
            <h3 className="mt-4 text-xs text-muted">Library</h3>
            <ul className="divide-y divide-line">
              {library.map((e) => (
                <Row key={e.name} exercise={e} onClick={() => pickFromLibrary(e)} />
              ))}
            </ul>
          </section>
        )}
        {!own.length && !library.length && <Empty icon={Library} title="Nothing found" />}
      </div>
    </Modal>
  );
}
