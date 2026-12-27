import { useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { Button, ErrorNote, Spinner } from "./components/ui";
import { SessionProvider, useSession } from "./lib/session";
import Dashboard from "./pages/Dashboard";
import Day from "./pages/Day";
import Exercises from "./pages/Exercises";
import Profile from "./pages/Profile";
import Progress from "./pages/Progress";
import Welcome from "./pages/Welcome";
import WorkoutDetail from "./pages/WorkoutDetail";
import Workouts from "./pages/Workouts";

// the username is asked only once, on the first launch
function Gate({ children }) {
  const { me, loading, error } = useSession();
  if (error) {
    return (
      <div className="mx-auto max-w-md p-6">
        <ErrorNote error={error} />
      </div>
    );
  }
  if (loading) return <Spinner className="min-h-dvh" />;
  return me ? children : <Welcome />;
}

function RecoveredNote() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div role="status" className="mx-auto flex max-w-md items-center gap-3 p-4 text-sm">
      <p className="flex-1">Your data was missing and has been brought back from the safety copy. Photos and videos are only in the backups you save yourself.</p>
      <Button onClick={() => setOpen(false)}>OK</Button>
    </div>
  );
}

export default function App({ recovered }) {
  return (
    <SessionProvider>
      {recovered && <RecoveredNote />}
      <HashRouter>
        <Gate>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="workouts" element={<Workouts />} />
              <Route path="workouts/:id" element={<WorkoutDetail />} />
              <Route path="day/:day" element={<Day />} />
              <Route path="exercises" element={<Exercises />} />
              <Route path="progress" element={<Progress />} />
              <Route path="profile" element={<Profile />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Gate>
      </HashRouter>
    </SessionProvider>
  );
}
