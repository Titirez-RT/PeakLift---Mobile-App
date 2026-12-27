// front and back of the body with every muscle as its own area
// a neutral body, lit muscles use the main color; levels: { muscle id: 0 to 1 }, higher means brighter
import { useId, useRef, useState } from "react";
import { BODY } from "../lib/bodyShapes";
import { muscleName } from "../lib/muscles";

// neutral shades of the background color, see theme.js
const SKIN = "var(--body-skin)";
const MUSCLE = "var(--body-muscle)";
const LINE = "var(--body-line)";

// deltoids and chest are one shape in the drawing, they are cut here into the parts people train separately
const CUTS = {
  front: {
    boxes: { inner: [[230, 0, 268, 1448]], outer: [[0, 0, 228, 1448], [500, 0, 224, 1448]], upper: [[0, 0, 724, 353]], lower: [[0, 355, 724, 1000]] },
    parts: [["front-delts", "deltoids", "inner"], ["side-delts", "deltoids", "outer"], ["upper-chest", "chest", "upper"], ["chest", "chest", "lower"]],
  },
  back: {
    boxes: { high: [[724, 0, 724, 372]], low: [[724, 375, 724, 1000]], inner: [[942, 0, 270, 1448]], outer: [[724, 0, 216, 1448], [1214, 0, 234, 1448]] },
    parts: [["rear-delts", "deltoids", "inner"], ["side-delts", "deltoids", "outer"], ["traps", "trapezius", "high"], ["lower-traps", "trapezius", "low"]],
  },
};
const VIEW = { front: "35 85 655 1275", back: "752 85 655 1275" };

const shapesOf = (side) => [
  ...Object.entries(BODY[side].muscles).map(([id, shapes]) => ({ id, shapes })),
  ...CUTS[side].parts.map(([id, shape, clip]) => ({ id, shapes: BODY[side][shape], clip })),
];
const SHAPES = { front: shapesOf("front"), back: shapesOf("back") };

export const visibleOn = (side, id) => SHAPES[side].some((m) => m.id === id);

function Side({ side, levels, active, onSelect }) {
  const prefix = useId().replace(/[^\w-]/g, "");
  const clipOf = (clip) => (clip ? `url(#${prefix}-${clip})` : undefined);
  const isOn = (id) => (levels[id] ?? 0) > 0 || id === active;
  // lit muscles are drawn last, above the edges of the neighbours
  const ordered = [...SHAPES[side]].sort((a, b) => isOn(a.id) - isOn(b.id) || (a.id === active) - (b.id === active));

  return (
    <svg viewBox={VIEW[side]} className="h-full w-full" aria-label={`Body, ${side}`}>
      <defs>
        {Object.entries(CUTS[side].boxes).map(([name, rects]) => (
          <clipPath key={name} id={`${prefix}-${name}`}>
            {rects.map(([x, y, width, height]) => (
              <rect key={x} x={x} y={y} width={width} height={height} />
            ))}
          </clipPath>
        ))}
      </defs>
      <path d={BODY[side].outline} fill={SKIN} stroke={LINE} strokeWidth="3" />
      {/* invisible wide edges, a tap between two muscles still finds the closest one */}
      {onSelect &&
        SHAPES[side].map(({ id, shapes, clip }) => (
          <g key={id} clipPath={clipOf(clip)} fill="transparent" stroke="transparent" strokeWidth="22" onClick={() => onSelect(id)}>
            {shapes.map((d) => (
              <path key={d.slice(0, 24)} d={d} />
            ))}
          </g>
        ))}
      {ordered.map(({ id, shapes, clip }) => {
        const on = isOn(id);
        const level = id === active ? 1 : Math.min(1, levels[id] ?? 0);
        // one solid color for fill and a wide edge, so the whole area is filled without gaps
        const fill = on ? `color-mix(in srgb, var(--color-accent) ${Math.round(35 + 65 * level)}%, ${SKIN})` : MUSCLE;
        return (
          <g
            key={id}
            data-muscle={id}
            onClick={onSelect && (() => onSelect(id))}
            className={onSelect ? "cursor-pointer" : undefined}
          >
            <title>{muscleName(id)}</title>
            <g clipPath={clipOf(clip)}>
              {/* a dark edge keeps two lit muscles apart, a white one marks the tapped muscle */}
              {on &&
                shapes.map((d) => (
                  <path key={d.slice(0, 24)} d={d} fill="none" stroke={id === active ? "#fff" : SKIN} strokeWidth={id === active ? 18 : 14} strokeLinejoin="round" />
                ))}
              <g fill={fill} stroke={on ? fill : LINE} strokeOpacity={on ? 1 : 0.55} strokeWidth={on ? 8 : 2} strokeLinejoin="round">
                {shapes.map((d) => (
                  <path key={d.slice(0, 24)} d={d} />
                ))}
              </g>
            </g>
          </g>
        );
      })}
      <path d={BODY[side].head} fill={SKIN} stroke={LINE} strokeWidth="3" />
    </svg>
  );
}

// both sides next to each other
export default function BodyMap({ levels, active, onSelect, className = "" }) {
  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`}>
      <Side side="front" levels={levels} active={active} onSelect={onSelect} />
      <Side side="back" levels={levels} active={active} onSelect={onSelect} />
    </div>
  );
}

// one large body that turns around, with a swipe or when side changes
export function TurningBody({ side, onTurn, levels, active, onSelect }) {
  const start = useRef(null);
  const [angle, setAngle] = useState(side === "back" ? 180 : 0);
  const shown = (angle / 180) % 2 === 0 ? "front" : "back";
  if (shown !== side) setAngle(angle + 180);

  const onPointerUp = (e) => {
    if (start.current !== null && Math.abs(e.clientX - start.current) > 40) onTurn(side === "front" ? "back" : "front");
    start.current = null;
  };

  return (
    <div
      className="aspect-[655/1275] h-full [perspective:900px] [touch-action:pan-y]"
      onPointerDown={(e) => (start.current = e.clientX)}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (start.current = null)}
    >
      <div className="relative size-full transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: `rotateY(${angle}deg)` }}>
        {["front", "back"].map((s) => (
          <div
            key={s}
            aria-hidden={s !== side}
            className={`absolute inset-0 [backface-visibility:hidden] ${s === "back" ? "[transform:rotateY(180deg)]" : ""} ${s === side ? "" : "pointer-events-none"}`}
          >
            <Side side={s} levels={levels} active={active} onSelect={onSelect} />
          </div>
        ))}
      </div>
    </div>
  );
}
