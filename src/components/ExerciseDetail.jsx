// everything about one exercise; the instructions stay closed until you ask for them
import { ChevronDown, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { METRICS, shortDate } from "../lib/format";
import { fromLibrary, guideOf } from "../lib/library";
import { exerciseLevels } from "../lib/muscles";
import { useApi } from "../lib/useApi";
import Body from "./Body";
import { AreaChart } from "./charts";
import { MediaGrid } from "./Media";
import { MuscleNames } from "./MusclePicker";
import { Button, Modal } from "./ui";

function Section({ title, children }) {
  return (
    <details className="group border-t border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={16} className="text-muted transition group-open:rotate-180" />
      </summary>
      <div className="pb-4 text-sm">{children}</div>
    </details>
  );
}

// only drawn when there is something to compare
function Evolution({ id }) {
  const { data: p } = useApi(`/reports/exercises/${id}`);
  if (!p || p.sessions.length < 2) return null;
  const metric = METRICS[p.metric];
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold">Your evolution</span>
        <span className="num text-sm text-accent">Best {metric.format(p.record)}</span>
      </div>
      <div className="mt-2">
        <AreaChart points={p.sessions.map((s) => ({ value: s.best, label: shortDate(s.performed_at), at: new Date(s.performed_at).getTime() }))} height={130} format={metric.format} />
      </div>
    </div>
  );
}

function Version({ label, name, onOpen }) {
  if (!name) return null;
  return (
    <button type="button" onClick={() => onOpen(fromLibrary(name))} className="flex min-h-11 w-full items-center gap-3 text-left">
      <span className="w-14 text-xs text-muted">{label}</span>
      <span className="text-accent">{name}</span>
    </button>
  );
}

// exercise: one of yours (with an id) or one from the library
export default function ExerciseDetail({ exercise: e, onOpen, onAdd, onEdit, onRemove, onClose }) {
  const guide = guideOf(e);
  const mine = Boolean(e.id);
  const levels = useMemo(() => exerciseLevels(e), [e]);

  return (
    <Modal key={e.name} title={e.name} onClose={onClose} full>
      <div className="space-y-5">
        {guide && (
          <p className="num text-sm text-muted">
            {guide.level}, {guide.amount}
          </p>
        )}
        <Body levels={levels} />
        <MuscleNames muscles={e.muscles} helpers={e.helpers} />
        {mine && <MediaGrid owner={`exercise-${e.id}`} version={e.updated_at} />}
        {mine && <Evolution id={e.id} />}
        {e.description && <p className="whitespace-pre-line break-words text-sm text-muted">{e.description}</p>}
        {e.video_url && (
          <a href={e.video_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm text-accent">
            <ExternalLink size={15} /> Open video
          </a>
        )}
        {guide && (
          <div className="border-b border-line">
            <Section title="How to do it">
              <ol className="list-decimal space-y-2 pl-5 marker:text-muted">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="mt-3 text-muted">
                <span className="text-warn">Avoid:</span> {guide.mistake}
              </p>
            </Section>
            {(guide.easier || guide.harder) && (
              <Section title="Easier and harder versions">
                <Version label="Easier" name={guide.easier} onOpen={onOpen} />
                <Version label="Harder" name={guide.harder} onOpen={onOpen} />
              </Section>
            )}
          </div>
        )}
        {mine ? (
          <div className="flex justify-end gap-2">
            {!e.library_name && (
              <Button icon={Pencil} onClick={() => onEdit(e)}>
                Edit
              </Button>
            )}
            <Button variant="danger" icon={Trash2} onClick={() => onRemove(e)}>
              {e.library_name ? "Remove" : "Delete"}
            </Button>
          </div>
        ) : (
          <Button variant="primary" icon={Plus} className="w-full" onClick={() => onAdd(e)}>
            Add to my exercises
          </Button>
        )}
      </div>
    </Modal>
  );
}
