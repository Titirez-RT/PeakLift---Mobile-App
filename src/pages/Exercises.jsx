// your exercises and the library; tap one to see everything about it
import { Check, ChevronRight, Library, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Choice } from "../components/Choice";
import ExerciseDetail from "../components/ExerciseDetail";
import ExerciseForm from "../components/ExerciseForm";
import { ExerciseText, matches, notAdded, sameName } from "../components/ExerciseList";
import SearchAndFilter from "../components/Filter";
import { Button, Confirm, Empty, ErrorNote, IconButton, Modal, PageHeader, Spinner } from "../components/ui";
import { api } from "../lib/api";
import { AREAS, inArea, LIBRARY } from "../lib/library";
import { areaOf, MUSCLE_GROUPS } from "../lib/muscles";
import { useApi } from "../lib/useApi";

// exercises with it as a main muscle first, then those where it only helps
const byMuscle = (list, id) => (id ? [...list.filter((e) => e.muscles.includes(id)), ...list.filter((e) => e.helpers.includes(id))] : list);

// body area first, then only the muscles of that area; cardio and skills use the whole body
function useBodyFilter(list) {
  const [area, setArea] = useState("");
  const [muscle, setMuscle] = useState("");
  const areas = useMemo(() => AREAS.filter((a) => list.some((e) => inArea(e, a))), [list]);
  const groups = useMemo(() => {
    const used = new Set(list.filter((e) => inArea(e, area)).flatMap((e) => [...e.muscles, ...e.helpers]));
    const ofArea = MUSCLE_GROUPS.filter((g) => g.area === area);
    return (ofArea.length ? ofArea : MUSCLE_GROUPS).flatMap((g) => g.muscles.filter(([id]) => used.has(id)).map(([id, label]) => ({ value: id, label, group: g.name })));
  }, [list, area]);

  const chooseArea = (next) => {
    setArea(next);
    // a muscle of another area would leave an empty list
    if (MUSCLE_GROUPS.some((g) => g.area === next) && areaOf(muscle) !== next) setMuscle("");
  };
  return {
    filtered: byMuscle(list, muscle).filter((e) => inArea(e, area)),
    sections: [
      { title: "Body area", options: areas.map((a) => ({ value: a, label: a })), value: area, onChange: chooseArea },
      { title: "Muscle", options: groups, value: muscle, onChange: setMuscle },
    ],
  };
}

function Row({ exercise, onOpen, children }) {
  return (
    <li className="flex items-center gap-2">
      <button type="button" onClick={() => onOpen(exercise)} className="min-h-14 min-w-0 flex-1 py-2 text-left">
        <ExerciseText exercise={exercise} />
      </button>
      {children}
    </li>
  );
}

function Mine({ list, onOpen, onLibrary }) {
  const [text, setText] = useState("");
  const { filtered, sections } = useBodyFilter(list);
  const shown = filtered.filter((e) => matches(e, text));

  if (!list.length) {
    return (
      <div className="text-center">
        <Empty icon={Library} title="No exercises yet">Take some from the library, or create your own.</Empty>
        <Button onClick={onLibrary}>Open the library</Button>
      </div>
    );
  }
  return (
    <>
      <div className="mb-3">
        <SearchAndFilter text={text} onText={setText} count={shown.length} sections={sections} />
      </div>
      {!shown.length && <Empty icon={Library} title="No exercises match" />}
      <ul className="divide-y divide-line">
        {shown.map((e) => (
          <Row key={e.id} exercise={e} onOpen={onOpen}>
            <ChevronRight size={16} className="mr-3 text-muted" />
          </Row>
        ))}
      </ul>
    </>
  );
}

function LibraryList({ mine, onOpen, onAdd }) {
  const [text, setText] = useState("");
  const { filtered, sections } = useBodyFilter(LIBRARY);
  const free = useMemo(() => new Set(notAdded(mine).map((e) => e.name)), [mine]);
  const shown = filtered.filter((e) => matches(e, text));

  return (
    <>
      <div className="mb-3">
        <SearchAndFilter text={text} onText={setText} count={shown.length} sections={sections} />
      </div>
      {!shown.length && <Empty icon={Library} title="No exercises match" />}
      <ul className="divide-y divide-line">
        {shown.map((e) => (
          <Row key={e.name} exercise={e} onOpen={onOpen}>
            {free.has(e.name) ? (
              <IconButton icon={Plus} label={`Add ${e.name}`} className="!text-accent" onClick={() => onAdd(e)} />
            ) : (
              <span className="flex size-11 items-center justify-center text-muted" title="In my exercises">
                <Check size={18} />
              </span>
            )}
          </Row>
        ))}
      </ul>
    </>
  );
}

export default function Exercises() {
  const { data, loading, error, reload } = useApi("/exercises");
  const [tab, setTab] = useState("mine");
  const [open, setOpen] = useState(null);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [actionError, setActionError] = useState(null);

  const run = async (work) => {
    try {
      await work();
      setActionError(null);
      await reload();
    } catch (err) {
      setActionError(err);
    }
  };
  const add = (e) => run(() => api.post("/exercises", e));
  // your own copy has the graph, so it is shown when there is one
  const shown = open && (data?.find((e) => sameName(e, open)) ?? open);

  return (
    <div>
      <PageHeader
        title="Exercises"
        action={
          <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>
            New exercise
          </Button>
        }
      />
      <div className="mb-4">
        <Choice
          label="Exercise list"
          value={tab}
          onChange={setTab}
          options={[
            { value: "mine", label: data?.length ? `My exercises (${data.length})` : "My exercises" },
            { value: "library", label: "Library" },
          ]}
        />
      </div>
      {loading && !data && <Spinner />}
      <div className="mb-3 empty:hidden">
        <ErrorNote error={error || actionError} />
      </div>
      {data && tab === "mine" && <Mine list={data} onOpen={setOpen} onLibrary={() => setTab("library")} />}
      {data && tab === "library" && <LibraryList mine={data} onOpen={setOpen} onAdd={add} />}
      {shown && (
        <ExerciseDetail
          exercise={shown}
          onOpen={setOpen}
          onAdd={add}
          onEdit={(e) => {
            setOpen(null);
            setEditing(e);
          }}
          onRemove={(e) => {
            setOpen(null);
            setRemoving(e);
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {editing && (
        <Modal title={editing.id ? "Edit exercise" : "New exercise"} onClose={() => setEditing(null)} full>
          <ExerciseForm
            exercise={editing.id ? editing : null}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              setTab("mine");
              reload();
            }}
          />
        </Modal>
      )}
      {removing && (
        <Confirm
          title={removing.library_name ? "Remove exercise" : "Delete exercise"}
          action={removing.library_name ? "Remove" : "Delete"}
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            run(() => api.del(`/exercises/${removing.id}`));
            setRemoving(null);
          }}
        >
          {removing.library_name
            ? `${removing.name} will be removed from your exercises. You can add it again from the library.`
            : `${removing.name} will be deleted from your exercises. This cannot be undone.`}
        </Confirm>
      )}
    </div>
  );
}
