// username and details, backup of all data
import { Download, ImagePlus, Save, Upload } from "lucide-react";
import { useRef, useState } from "react";
import Avatar from "../components/Avatar";
import ColorSettings from "../components/ColorSettings";
import { Button, Card, CardHeader, Confirm, ErrorNote, Field, Input, PageHeader, TextArea } from "../components/ui";
import { api } from "../lib/api";
import { toLocalInput } from "../lib/format";
import { avatarFromFile } from "../lib/images";
import { saveFile } from "../lib/native";
import { useSession } from "../lib/session";
import { exportBackup, importBackup } from "../lib/store";

// saved as soon as it is chosen
function PictureSetting() {
  const { me, setMe } = useSession();
  const input = useRef(null);
  const [error, setError] = useState(null);

  const save = async (getImage) => {
    setError(null);
    try {
      setMe(await api.put("/users/me", { image: await getImage() }));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="mb-4">
      <div className="flex items-center gap-4">
        <Avatar me={me} className="size-20 text-3xl" />
        <div className="flex flex-wrap gap-2">
          <Button icon={ImagePlus} onClick={() => input.current.click()}>
            {me.image ? "Change picture" : "Add picture"}
          </Button>
          {me.image && (
            <Button variant="subtle" onClick={() => save(() => null)}>
              Remove
            </Button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        aria-label="Profile picture"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (file) save(() => avatarFromFile(file));
        }}
      />
      <div className="mt-3 empty:hidden">
        <ErrorNote error={error} />
      </div>
    </div>
  );
}

function ProfileForm() {
  const { me, setMe } = useSession();
  const [form, setForm] = useState({ username: me.username, bio: me.bio ?? "", height_cm: me.height_cm ?? "" });
  const [state, setState] = useState({ saving: false, saved: false, error: null });

  const change = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setState({ saving: false, saved: false, error: null });
  };

  const submit = async (e) => {
    e.preventDefault();
    setState({ saving: true, saved: false, error: null });
    try {
      const updated = await api.put("/users/me", {
        username: form.username,
        bio: form.bio,
        height_cm: form.height_cm === "" ? null : Number(form.height_cm),
      });
      setMe(updated);
      setForm((f) => ({ ...f, username: updated.username }));
      setState({ saving: false, saved: true, error: null });
    } catch (err) {
      setState({ saving: false, saved: false, error: err });
    }
  };

  return (
    <Card>
      <CardHeader title="Your details" />
      <PictureSetting />
      <form onSubmit={submit} className="space-y-3">
        <Field label="Username">
          <Input required maxLength={30} autoComplete="off" value={form.username} onChange={change("username")} />
        </Field>
        <Field label="Height (cm)">
          <Input type="number" inputMode="decimal" min={51} max={279} step={0.1} className="num" value={form.height_cm} onChange={change("height_cm")} />
        </Field>
        <Field label="Bio">
          <TextArea value={form.bio} maxLength={1000} onChange={change("bio")} />
        </Field>
        <ErrorNote error={state.error} />
        <div className="flex items-center justify-end gap-3">
          {state.saved && <span className="text-xs text-accent">Saved</span>}
          <Button type="submit" variant="primary" icon={Save} loading={state.saving}>
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Backup() {
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const save = async () => {
    setError(null);
    try {
      setBusy(true);
      await saveFile(await exportBackup(), `peaklift-backup-${toLocalInput().slice(0, 10)}.peaklift`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    try {
      const chosen = file;
      setFile(null);
      setBusy(true);
      await importBackup(chosen);
      window.location.reload();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Backup" />
      <p className="text-sm text-muted">
        Your data exists only on this device. Uninstalling the app deletes it, so save a copy from time to time. Photos and videos are included.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button icon={Download} loading={busy} onClick={save}>
          Save backup
        </Button>
        <Button icon={Upload} disabled={busy} onClick={() => input.current.click()}>
          Restore backup
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        aria-label="Backup file"
        className="hidden"
        onChange={(e) => {
          setError(null);
          setFile(e.target.files[0] ?? null);
          e.target.value = "";
        }}
      />
      <div className="mt-3">
        <ErrorNote error={error} />
      </div>
      {file && (
        <Confirm title="Restore backup" action="Replace my data" onClose={() => setFile(null)} onConfirm={restore}>
          Everything in the app now will be replaced with the contents of {file.name}. This cannot be undone.
        </Confirm>
      )}
    </Card>
  );
}

export default function Profile() {
  return (
    <div>
      <PageHeader title="Profile" subtitle="Your details, colors and backup" />
      <div className="mx-auto max-w-3xl space-y-4">
        <ProfileForm />
        <ColorSettings />
        <Backup />
      </div>
    </div>
  );
}
