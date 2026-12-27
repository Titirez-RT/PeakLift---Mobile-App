// page content with a tab bar at the bottom, in reach of the thumb
import { ChartColumn, Dumbbell, LayoutDashboard, Library, User } from "lucide-react";
import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Home", icon: LayoutDashboard, end: true },
  { to: "/workouts", label: "Workouts", icon: Dumbbell },
  { to: "/exercises", label: "Exercises", icon: Library },
  { to: "/progress", label: "Progress", icon: ChartColumn },
  { to: "/profile", label: "Profile", icon: User },
];

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {/* keeps scrolled content from showing behind the status bar */}
      <div className="fixed inset-x-0 top-0 z-30 h-[var(--safe-top)] bg-bg" />
      <main className="mx-auto max-w-6xl px-4 pb-[calc(5.5rem+var(--safe-bottom))] pt-[calc(1.25rem+var(--safe-top))]">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[var(--safe-bottom)]">
        <div className="mx-auto flex h-16 max-w-lg">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center gap-1 text-[11px] transition ${isActive ? "text-accent" : "text-muted"}`
              }
            >
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
