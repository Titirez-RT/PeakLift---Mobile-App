// the body in a frame that is equally high in 2D and 3D, with one row of buttons below it
// the choice between 2D and 3D is the same on every screen and remembered on this phone
import { Component, lazy, Suspense, useRef, useState, useSyncExternalStore } from "react";
import BodyMap, { TurningBody } from "./BodyMap";

const Body3D = lazy(() => import("./Body3D"));

const KEY = "peaklift:body-view";
const read = () => {
  try {
    return localStorage.getItem(KEY) === "2d" ? "2d" : "3d";
  } catch {
    return "3d";
  }
};
let saved = read();
const listeners = new Set();
const listen = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
const save = (view) => {
  saved = view;
  try {
    localStorage.setItem(KEY, view);
  } catch {
    // the choice is only kept until the app closes
  }
  listeners.forEach((f) => f());
};

class Catch extends Component {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const TURNS = [["Front", 0], ["Side", Math.PI / 2], ["Back", Math.PI]];
const same = (a, b) => Math.cos(a - b) > 0.97;

function Small({ on, radio, onClick, children }) {
  return (
    <button
      type="button"
      {...(radio ? { role: "radio", "aria-checked": on } : { "aria-pressed": on })}
      onClick={onClick}
      className={`min-h-9 rounded-lg px-2.5 text-sm ${on ? (radio ? "bg-accent/15 font-semibold text-accent" : "bg-raised text-ink") : "text-muted"}`}
    >
      {children}
    </button>
  );
}

// with side and onTurn one large body that turns, without them the drawing shows front and back together
export default function Body({ side, onTurn, levels, active, onSelect }) {
  const view = useSyncExternalStore(listen, () => saved);
  const [failed, setFailed] = useState(false);
  const [angle, setAngle] = useState(side === "back" ? Math.PI : 0);
  const control = useRef(null);
  const turning = Boolean(onTurn);
  const flat = failed || view === "2d";
  const body = { levels, active, onSelect };

  const choose = (next) => {
    setFailed(false);
    save(next);
  };

  return (
    <div>
      <div className={turning ? "h-[27.25rem]" : "h-[19.5rem]"}>
        {flat ? (
          <div className="flex h-full items-center justify-center">
            {turning ? <TurningBody side={side} onTurn={onTurn} {...body} /> : <BodyMap {...body} className="w-full max-w-[20.5rem]" />}
          </div>
        ) : (
          <Catch onFail={() => setFailed(true)}>
            <Suspense>
              <Body3D side={side} onTurn={onTurn} {...body} onAngle={setAngle} control={control} onFail={() => setFailed(true)} />
            </Suspense>
          </Catch>
        )}
      </div>
      <div className="mt-2 flex h-11 items-center justify-center gap-3">
        <div role="radiogroup" aria-label="Body view" className="flex gap-1 rounded-xl bg-white/[0.06] p-1">
          <Small radio on={flat} onClick={() => choose("2d")}>
            2D
          </Small>
          <Small radio on={!flat} onClick={() => choose("3d")}>
            3D
          </Small>
        </div>
        {(!flat || turning) && (
          <div className="flex gap-1">
            {TURNS.filter(([name]) => !flat || name !== "Side").map(([name, to]) => (
              <Small
                key={name}
                on={flat ? side === name.toLowerCase() : same(angle, to)}
                onClick={() => (flat ? onTurn(name.toLowerCase()) : control.current?.turnTo(to, true))}
              >
                {name}
              </Small>
            ))}
          </div>
        )}
      </div>
      {failed && <p className="mt-1 text-center text-xs text-muted">3D does not work on this phone</p>}
    </div>
  );
}
