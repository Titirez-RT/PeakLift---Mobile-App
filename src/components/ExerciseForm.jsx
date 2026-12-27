// create or edit one of your exercises
import { useState } from "react";
import { api } from "../lib/api";
import { dropUnsaved } from "../lib/media";
import { LoadPicker, TrackingPicker } from "./Choice";
import MediaField from "./Media";
import MusclePicker from "./MusclePicker";
import { Button, ErrorNote, Field, Input, TextArea } from "./ui";

const FIELDS = ["name", "description", "video_url"];

export default function ExerciseForm({ exercise, initialName = "", onSaved, onCancel }) {
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(FIELDS.map((f) => [f, exercise?.[f] ?? ""])),
    ...(exercise ? {} : { name: initialName }),
    muscles: exercise?.muscles ?? [],
    helpers: exercise?.helpers ?? [],
    tracking: exercise?.tracking ?? "reps",
    bodyweight: exercise?.bodyweight ?? false,
    // photos and videos: undefined means unchanged
    media: undefined,
  }));
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(exercise ? await api.put(`/exercises/${exercise.id}`, form) : await api.post("/exercises", form));
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    dropUnsaved(form.media).catch(() => {});
    onCancel();
  };

  const input = (key, props = {}) => (
    <Input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Name">{input("name", { required: true, maxLength: 120 })}</Field>
      <div>
        <div className="mb-1.5 text-xs text-muted">Tap a muscle once for main, twice for helper</div>
        <MusclePicker muscles={form.muscles} helpers={form.helpers} onChange={(change) => setForm((f) => ({ ...f, ...change }))} />
      </div>
      <div>
        <div className="mb-1.5 text-xs text-muted">Track in</div>
        <TrackingPicker value={form.tracking} onChange={(tracking) => setForm({ ...form, tracking })} />
        {form.tracking === "cardio" && <div className="mt-1 text-xs text-muted/70">Logged with minutes and distance</div>}
      </div>
      <div className={form.tracking === "cardio" ? "hidden" : ""}>
        <div className="mb-1.5 text-xs text-muted">Weight type</div>
        <LoadPicker value={form.bodyweight} onChange={(bodyweight) => setForm({ ...form, bodyweight })} />
        <div className="mt-1 text-xs text-muted/70">Bodyweight uses your weight on the day of the workout. You can switch both for a single workout.</div>
      </div>
      <Field label="Description">
        <TextArea maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <MediaField owner={exercise && `exercise-${exercise.id}`} onChange={(media) => setForm((f) => ({ ...f, media }))} onBusy={setAdding} />
      <Field label="Video link (optional)" hint="Only opens in your browser when you tap it">{input("video_url", { type: "url", inputMode: "url", placeholder: "https://" })}</Field>
      <ErrorNote error={error} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="subtle" onClick={cancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={saving} disabled={adding}>
          Save
        </Button>
      </div>
    </form>
  );
}
