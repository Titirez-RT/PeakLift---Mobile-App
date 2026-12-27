// first launch: ask for a username, nothing else
import { useState } from "react";
import { Button, ErrorNote, Field, Input } from "../components/ui";
import { api } from "../lib/api";
import { useSession } from "../lib/session";

export default function Welcome() {
  const { setMe } = useSession();
  const [username, setUsername] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      setMe(await api.put("/users/me", { username }));
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <img src="./favicon.svg" alt="" className="mb-5 size-14" />
        <h1 className="text-3xl font-bold tracking-tight">Welcome to PeakLift</h1>
        <p className="mt-2 text-sm text-muted">What should we call you? Everything you log stays on this device.</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Username" hint="You can change it later in Profile">
          <Input required autoFocus autoComplete="off" maxLength={30} value={username} onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <ErrorNote error={error} />
        <Button type="submit" variant="primary" className="w-full" loading={saving} disabled={!username.trim()}>
          Start
        </Button>
      </form>
    </div>
  );
}
