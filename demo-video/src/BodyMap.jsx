// the app's 2D body (src/components/BodyMap.jsx), with muscles that can light up one after another
import { BODY } from "../../src/lib/bodyShapes.js";
import { C } from "./theme.js";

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

function Side({ side, levels, active, reveal }) {
  const clipOf = (clip) => (clip ? `url(#${side}-${clip})` : undefined);
  const lit = SHAPES[side].filter(({ id }) => levels[id] > 0 || id === active).sort((a, b) => (a.id === active) - (b.id === active));
  return (
    <svg viewBox={VIEW[side]} style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        {Object.entries(CUTS[side].boxes).map(([name, rects]) => (
          <clipPath key={name} id={`${side}-${name}`}>
            {rects.map(([x, y, width, height]) => <rect key={x} x={x} y={y} width={width} height={height} />)}
          </clipPath>
        ))}
      </defs>
      <path d={BODY[side].outline} fill={C.skin} stroke={C.bodyLine} strokeWidth="3" />
      {SHAPES[side].map(({ id, shapes, clip }) => (
        <g key={id} clipPath={clipOf(clip)} fill={C.muscle} stroke={C.bodyLine} strokeOpacity={0.55} strokeWidth={2} strokeLinejoin="round">
          {shapes.map((d, i) => <path key={i} d={d} />)}
        </g>
      ))}
      {lit.map(({ id, shapes, clip }) => {
        const level = id === active ? 1 : Math.min(1, levels[id]);
        const fill = `color-mix(in srgb, ${C.accent} ${Math.round(35 + 65 * level)}%, ${C.skin})`;
        return (
          <g key={id} clipPath={clipOf(clip)} opacity={reveal(id)} strokeLinejoin="round">
            {shapes.map((d, i) => <path key={i} d={d} fill="none" stroke={id === active ? "#fff" : C.skin} strokeWidth={id === active ? 18 : 14} />)}
            <g fill={fill} stroke={fill} strokeWidth={8}>
              {shapes.map((d, i) => <path key={i} d={d} />)}
            </g>
          </g>
        );
      })}
      <path d={BODY[side].head} fill={C.skin} stroke={C.bodyLine} strokeWidth="3" />
    </svg>
  );
}

export const BodyMap = (props) => (
  <div style={{ height: 312, display: "flex", justifyContent: "center", alignItems: "center", gap: 8 }}>
    {["front", "back"].map((side) => (
      <div key={side} style={{ flex: 1, height: 302 }}>
        <Side side={side} {...props} />
      </div>
    ))}
  </div>
);
