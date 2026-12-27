// colors of the app: every change is visible right away and saved a moment later
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useSession } from "../lib/session";
import { applyColors, DEFAULT_COLORS, isHex, PRESETS, shades, toHex, toHsl, validColors } from "../lib/theme";
import { Choice } from "./Choice";
import { Button, Card, CardHeader, ErrorNote, Field, Input } from "./ui";

const PARTS = [
  { value: "accent", label: "Main" },
  { value: "background", label: "Background" },
];
const HINTS = {
  accent: "Buttons, charts and worked muscles. Very dark colors are made lighter so you can read them.",
  background: "Your color tints the background. It always stays dark, so text is easy to read.",
};
const HUES = `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`).join(", ")})`;

function Slider({ label, max, value, track, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 flex justify-between text-xs text-muted">
        {label} <span className="num">{value}</span>
      </span>
      <input type="range" min={0} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="color-slider" style={{ background: track }} />
    </label>
  );
}

function Swatch({ color, selected, onClick }) {
  return (
    <button
      type="button"
      aria-label={`Use ${color}`}
      aria-pressed={selected}
      onClick={onClick}
      className={`size-10 rounded-full border-2 ${selected ? "border-ink" : "border-transparent"}`}
      style={{ background: color }}
    />
  );
}

export default function ColorSettings() {
  const { me, setMe } = useSession();
  const [colors, setColors] = useState(() => validColors(me.colors));
  const [part, setPart] = useState("accent");
  // the sliders keep their own position: a gray or black color has no hue to read back
  const [hsl, setHsl] = useState(() => toHsl(colors.accent));
  const [text, setText] = useState(colors.accent);
  const [error, setError] = useState(null);
  const unsaved = useRef(null);
  const timer = useRef(null);

  const save = useRef(null);
  save.current = async () => {
    clearTimeout(timer.current);
    if (!unsaved.current) return;
    const next = unsaved.current;
    unsaved.current = null;
    try {
      setMe(await api.put("/users/me", { colors: next }));
    } catch (err) {
      setError(err);
    }
  };
  // leaving the page saves the last change too
  useEffect(() => () => void save.current(), []);

  const update = (next) => {
    setColors(next);
    applyColors(next);
    unsaved.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save.current(), 400);
  };

  const show = (color) => {
    setHsl(toHsl(color));
    setText(color);
  };
  const choose = (color) => {
    show(color);
    update({ ...colors, [part]: color });
  };
  const slide = (change) => {
    const next = { ...hsl, ...change };
    setHsl(next);
    setText(toHex(next));
    update({ ...colors, [part]: toHex(next) });
  };
  const type = (value) => {
    setText(value);
    const color = (value.startsWith("#") ? value : `#${value}`).toLowerCase();
    if (isHex(color)) {
      setHsl(toHsl(color));
      update({ ...colors, [part]: color });
    }
  };

  return (
    <Card>
      <CardHeader
        title="Colors"
        action={
          <Button
            variant="subtle"
            icon={RotateCcw}
            className="min-h-9 px-2.5 text-xs"
            onClick={() => {
              update(DEFAULT_COLORS);
              show(DEFAULT_COLORS[part]);
            }}
          >
            Reset
          </Button>
        }
      />
      <div className="space-y-5">
        <Choice
          label="What to color"
          options={PARTS}
          value={part}
          onChange={(next) => {
            setPart(next);
            show(colors[next]);
          }}
        />
        <p className="text-xs text-muted">{HINTS[part]}</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((color) => (
            <Swatch key={color} color={color} selected={colors[part] === color} onClick={() => choose(color)} />
          ))}
        </div>
        <Slider label="Color" max={359} value={hsl.h} track={HUES} onChange={(h) => slide({ h })} />
        <Slider label="Strength" max={100} value={hsl.s} track={`linear-gradient(to right, hsl(${hsl.h} 0% 50%), hsl(${hsl.h} 100% 50%))`} onChange={(s) => slide({ s })} />
        {part === "accent" && (
          <Slider
            label="Brightness"
            max={100}
            value={hsl.l}
            track={`linear-gradient(to right, #000, hsl(${hsl.h} ${hsl.s}% 50%), #fff)`}
            onChange={(l) => slide({ l })}
          />
        )}
        <div className="flex items-end gap-3">
          <span className="size-11 shrink-0 rounded-xl" style={{ background: colors[part] }} />
          <Field label="Color code" className="flex-1">
            <Input value={text} maxLength={7} autoComplete="off" autoCapitalize="none" spellCheck={false} className="num" onChange={(e) => type(e.target.value)} onBlur={() => setText(colors[part])} />
          </Field>
        </div>
        {part === "accent" && (
          <div>
            <div className="mb-2 text-xs text-muted">Matching shades, tap one to use it</div>
            <div className="flex overflow-hidden rounded-xl">
              {shades(colors).map((color, i) => (
                <button key={i} type="button" aria-label={`Shade ${i + 1}`} onClick={() => choose(color)} className="h-11 flex-1" style={{ background: color }} />
              ))}
            </div>
          </div>
        )}
        <ErrorNote error={error} />
      </div>
    </Card>
  );
}
