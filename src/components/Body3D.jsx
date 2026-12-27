// the body in 3D, fills its frame; control.current.turnTo turns it, onFail is called when the phone cannot show it
import { useEffect, useRef } from "react";
import { createBody } from "../lib/body3d";

const half = (angle) => (Math.cos(angle) >= -0.01 ? "front" : "back");

export default function Body3D({ side, onTurn, onAngle, levels, active, onSelect, onFail, control }) {
  const box = useRef(null);
  const angle = useRef(side === "back" ? Math.PI : 0);
  const latest = useRef({});
  latest.current = { levels, active, onSelect, onTurn, onAngle, onFail, side };

  useEffect(() => {
    let gone = false;
    let body = null;
    latest.current.onAngle(angle.current);
    createBody(box.current, {
      angle: angle.current,
      onTap: (id) => latest.current.onSelect?.(id),
      onTurn: (a) => {
        angle.current = a;
        latest.current.onAngle(a);
        if (half(a) !== latest.current.side) latest.current.onTurn?.(half(a));
      },
      onLost: () => latest.current.onFail(),
    }).then(
      (made) => {
        if (gone) return made.destroy();
        body = control.current = made;
        made.paint(latest.current.levels, latest.current.active);
      },
      () => !gone && latest.current.onFail(),
    );
    return () => {
      gone = true;
      body?.destroy();
      control.current = null;
    };
  }, [control]);

  useEffect(() => control.current?.paint(levels, active), [levels, active, control]);
  // turns when the page asks for the other side
  useEffect(() => {
    if (side && half(angle.current) !== side) control.current?.turnTo(side === "back" ? Math.PI : 0);
  }, [side, control]);

  return <div ref={box} role="img" aria-label="3D body. Drag to turn, pinch to zoom" className="size-full select-none overflow-hidden [&>canvas]:block" />;
}
