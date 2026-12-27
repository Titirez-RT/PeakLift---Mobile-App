// the app's screens rebuilt from src/pages and src/components; f is the frame inside the beat
import { Calendar, ChevronDown, ChevronRight, Dumbbell, HeartPulse, Minus, PersonStanding, Plus, Repeat, Search, SlidersHorizontal, Timer, Trash2 } from "lucide-react";
import { MUSCLE_GROUPS, sortMuscles } from "../../src/lib/muscles.js";
import { Body3D, FAR, MIDDLE } from "./Body3D.jsx";
import { BodyMap } from "./BodyMap.jsx";
import { bench, CHEST, countSets, exercise, lastTime, levels, mostSets, muscleName, PLAN, today, week, workText } from "./data.js";
import { C } from "./theme.js";
import { glide, move, T } from "./timeline.js";
import { Card, CardHeader, Chip, Choice, Dialog, Field, Label, NUM, Page, Row } from "./ui.jsx";

const names = (e) => e.muscles.map(muscleName).join(", ");
const Square = ({ children, dim }) => <Row style={{ width: 44, height: 44, justifyContent: "center", color: C.muted, opacity: dim ? 0.3 : 1 }}>{children}</Row>;

// ---- beat 2: plan a workout by muscle group

export const PLAN_TAPS = { chest: 30, bench: 58, more: 90 };

function Group({ name, sets }) {
  return (
    <Row style={{ minHeight: 48, justifyContent: "space-between", gap: 8, borderRadius: 12, padding: "6px 12px", background: sets ? C.soft : C.field }}>
      <div>
        <div style={{ fontSize: 14, lineHeight: "17.5px", fontWeight: sets ? 500 : 400, color: sets ? C.accent : C.ink }}>{name}</div>
        <Label style={NUM}>{sets ? countSets(sets) : "Not in the plan"}</Label>
      </div>
      <Plus size={16} color={C.muted} style={{ flexShrink: 0 }} />
    </Row>
  );
}

function PlanForm({ f }) {
  const picked = f >= PLAN_TAPS.bench + 5;
  const sets = f >= PLAN_TAPS.more + 2 ? 4 : 3;
  return (
    <Dialog title="Plan workout" scroll={glide(f, [68, 84], [0, 150])}>
      <Label style={{ marginBottom: 6 }}>Title</Label>
      <Field>Push day</Field>
      <Row style={{ gap: 8, marginTop: 8, overflow: "hidden" }}>
        {["Push day", "Pull day", "Leg day", "Upper body"].map((t, i) => <Chip key={t} on={!i}>{t}</Chip>)}
      </Row>
      <Label style={{ margin: "16px 0 6px" }}>Date and time</Label>
      <Field style={{ justifyContent: "space-between" }}>11/12/2026, 18:00 <Calendar size={15} /></Field>
      <Label style={{ margin: "12px 0 6px" }}>Notes</Label>
      <Field style={{ height: 60 }} />
      <Label style={{ margin: "22px 0 6px" }}>Muscle groups, tap one to add an exercise</Label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {MUSCLE_GROUPS.map(({ name }) => <Group key={name} name={name} sets={picked && name === "Chest" ? sets : 0} />)}
      </div>
      <div style={{ marginTop: 16, borderRadius: 12, background: "rgba(255,255,255,0.03)", padding: 12 }}>
        <Row>
          <Row style={{ flex: 1, height: 44, padding: "0 4px", justifyContent: "space-between" }}>
            {picked ? (
              <div>
                <div style={{ fontSize: 16, lineHeight: "24px", fontWeight: 600 }}>Bench press</div>
                <Label>{names(exercise("Bench press"))}</Label>
              </div>
            ) : (
              <span style={{ fontSize: 16, color: C.accent }}>Choose exercise</span>
            )}
            <ChevronRight size={16} color={C.muted} />
          </Row>
          <Square dim><Trash2 size={18} /></Square>
        </Row>
        <Row style={{ marginTop: 8, justifyContent: "space-between", fontSize: 14, color: C.muted }}>
          Planned sets
          <Row style={{ gap: 4 }}>
            <Square><Minus size={18} /></Square>
            <span style={{ width: 24, textAlign: "center", fontSize: 16, fontWeight: 600, color: C.ink, ...NUM }}>{sets}</span>
            <Square><Plus size={18} /></Square>
          </Row>
        </Row>
      </div>
      <Row style={{ marginTop: 12, height: 44, borderRadius: 12, background: "rgba(255,255,255,0.05)", justifyContent: "center", gap: 8, fontSize: 14 }}><Plus size={16} /> Add exercise</Row>
    </Dialog>
  );
}

const PickRow = ({ e, last }) => (
  <div style={{ height: 57, paddingTop: 10, borderBottom: last ? "none" : `1px solid ${C.line}` }}>
    <div style={{ fontSize: 14, lineHeight: "20px", fontWeight: 500 }}>{e.name}</div>
    <Label>{names(e)}</Label>
  </div>
);

const Picker = () => (
  <Dialog title="Choose exercise">
    <Row style={{ gap: 8 }}>
      <Field style={{ flex: 1, gap: 9, color: "rgba(148,163,184,0.6)" }}><Search size={16} color={C.muted} /> Search exercises</Field>
      <Row style={{ height: 44, gap: 8, padding: "0 16px", borderRadius: 12, background: "rgba(255,255,255,0.05)", color: C.accent, fontSize: 14 }}><SlidersHorizontal size={16} /> Filter</Row>
    </Row>
    <Row style={{ height: 36, marginTop: 12, gap: 8, fontSize: 12, color: C.accent }}>Chest <span style={{ color: C.muted, textDecoration: "underline", textUnderlineOffset: 2 }}>Clear</span></Row>
    <Row style={{ height: 44, marginTop: 12, gap: 8, fontSize: 14, color: C.accent }}><Plus size={16} /> Create a new exercise</Row>
    <Label style={{ marginTop: 28 }}>My exercises</Label>
    <PickRow e={exercise("Bench press")} last />
    <Label style={{ marginTop: 15 }}>Library</Label>
    {CHEST.map((e) => <PickRow key={e.name} e={e} />)}
  </Dialog>
);

export function PlanScreen({ f }) {
  const open = move(f, [PLAN_TAPS.chest + 5, PLAN_TAPS.chest + 15], [0, 1]) - move(f, [PLAN_TAPS.bench + 5, PLAN_TAPS.bench + 15], [0, 1]);
  return (
    <>
      <PlanForm f={f} />
      {open > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, open * 2), transform: `translateY(${(1 - open) * 120}px)` }}>
          <Picker />
        </div>
      )}
    </>
  );
}

// ---- beat 3: log the sets, with the last result in view

export const LOG_TAPS = [34, 50, 62, 74];
const TRACK = [["Reps", Repeat], ["Seconds", Timer], ["Cardio", HeartPulse]];
const LOAD = [["Weights", Dumbbell], ["Bodyweight", PersonStanding]];
const COLUMNS = { display: "grid", gridTemplateColumns: "32px 1fr 1fr 44px", gap: 8, alignItems: "center" };

function Lift({ name, sets, f, glow = 0 }) {
  const typed = (i) => (f === undefined ? "0" : String(today).slice(0, Math.max(0, Math.ceil((f - LOG_TAPS[i] - 3) / 2))) || "0");
  const focus = f === undefined ? -1 : LOG_TAPS.findLastIndex((t) => f >= t + 2);
  return (
    <div style={{ borderRadius: 12, background: "rgba(255,255,255,0.03)", padding: 12, marginBottom: 12 }}>
      <Row>
        <Row style={{ flex: 1, height: 44, padding: "0 4px", justifyContent: "space-between", fontSize: 16, fontWeight: 600 }}>{name}<ChevronRight size={16} color={C.muted} /></Row>
        <Square><Trash2 size={18} /></Square>
      </Row>
      <Label style={{ padding: "0 4px", ...NUM }}>
        <span style={{ borderRadius: 6, boxShadow: `0 0 0 5px rgba(0,229,255,${0.16 * glow})`, background: `rgba(0,229,255,${0.16 * glow})`, color: `color-mix(in srgb, ${C.accent} ${glow * 100}%, ${C.muted})` }}>Last time: {lastTime(name)}</span>
      </Label>
      <Choice options={TRACK} value="Reps" style={{ marginTop: 12 }} />
      <Choice options={LOAD} value="Weights" style={{ marginTop: 8 }} />
      <Label style={{ ...COLUMNS, margin: "12px 0 8px", padding: "0 4px" }}><span>Set</span><span>Reps</span><span>Weight (kg)</span></Label>
      {Array.from({ length: sets }, (_, i) => (
        <div key={i} style={{ ...COLUMNS, marginBottom: 8 }}>
          <span style={{ textAlign: "center", fontSize: 14, color: C.muted, ...NUM }}>{i + 1}</span>
          <Field>8</Field>
          <Field focus={focus === i}>{typed(i)}</Field>
          <Square><Minus size={18} /></Square>
        </div>
      ))}
      <Row style={{ height: 44, padding: "0 16px", gap: 8, fontSize: 14, color: C.muted }}><Plus size={16} /> Add set</Row>
    </div>
  );
}

export const LogScreen = ({ f }) => (
  <Dialog title="Complete workout">
    <Lift name="Bench press" sets={PLAN[0].sets} f={f} glow={move(f, [8, 16], [0, 1]) - 0.55 * move(f, [30, 44], [0, 1])} />
    <Lift name={PLAN[1].name} sets={PLAN[1].sets} />
  </Dialog>
);

// ---- beat 4: home, muscles worked

const SPIN = T.spin - T.muscles;
export const HOME_TAPS = { chest: 46, view3d: SPIN, lats: SPIN + 104, front: SPIN + 184, progress: SPIN + 245 };
export const DRAG = [SPIN + 22, SPIN + 88];
export const PINCH = [SPIN + 128, SPIN + 154];
const BACK = [HOME_TAPS.front + 3, HOME_TAPS.front + 28];
export const CLOSE = 2.5; // camera distance after the pinch

// where the camera of the 3D body is
export const cameraAt = (f) => {
  const zoom = glide(f, PINCH, [0, 1]) - glide(f, BACK, [0, 1]);
  return { angle: glide(f, DRAG, [0, Math.PI]) + glide(f, BACK, [0, Math.PI]), distance: FAR - (FAR - CLOSE) * zoom, height: MIDDLE + 0.14 * zoom };
};
const order = sortMuscles(Object.keys(levels));

export function HomeScreen({ f }) {
  const active = f >= HOME_TAPS.lats + 3 ? "lats" : f >= HOME_TAPS.chest + 3 ? "chest" : null;
  const solid = f >= HOME_TAPS.view3d + 3;
  const camera = cameraAt(f);
  const facing = [["Front", 0], ["Side", Math.PI / 2], ["Back", Math.PI]].map(([name, at]) => [name, Math.cos(camera.angle - at) > 0.97]);
  const reveal = (id) => (id === active ? 1 : move(f, [8 + order.indexOf(id) * 1.1, 18 + order.indexOf(id) * 1.1], [0, 1]));
  return (
    <Page tab="Home">
      <Row style={{ justifyContent: "space-between", padding: "0 4px", marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 14, lineHeight: "20px", color: C.muted }}>Friday 11 December</div>
          <div style={{ marginTop: 4, fontSize: 24, lineHeight: "32px", fontWeight: 700, letterSpacing: "-0.025em" }}>Good evening, Rares</div>
        </div>
        <Row style={{ width: 48, height: 48, borderRadius: 99, background: C.soft, color: C.accent, justifyContent: "center", fontSize: 18, fontWeight: 600 }}>R</Row>
      </Row>
      <Card>
        <CardHeader title="Muscles worked" side="Last 7 days" />
        <div style={{ position: "relative", height: 312 }}>
          {!solid && <BodyMap levels={levels} active={active} reveal={reveal} />}
          {/* mounted early, so the model is ready when it is shown */}
          <div style={{ position: "absolute", inset: 0, opacity: solid ? move(f, [HOME_TAPS.view3d + 2, HOME_TAPS.view3d + 12], [0, 1]) : 0 }}>
            <Body3D levels={levels} active={active} {...camera} />
          </div>
        </div>
        <Row style={{ justifyContent: "center", gap: 12, marginTop: 8 }}>
          <Choice options={[["2D"], ["3D"]]} value={solid ? "3D" : "2D"} style={{ width: 90, boxSizing: "border-box" }} />
          {solid && (
            <Row style={{ gap: 4 }}>
              {facing.map(([name, on]) => <Row key={name} style={{ height: 36, borderRadius: 8, padding: "0 10px", fontSize: 14, background: on ? C.raised : "none", color: on ? C.ink : C.muted }}>{name}</Row>)}
            </Row>
          )}
        </Row>
        <div style={{ marginTop: 16, textAlign: "center", fontSize: 14, lineHeight: "20px", color: C.muted, ...NUM }}>
          {active ? <><span style={{ fontWeight: 600, color: C.ink }}>{muscleName(active)}</span> {workText(active)}</> : "Tap a muscle to see its sets"}
        </div>
        <Label style={{ marginTop: 8, textAlign: "center", ...NUM }}>Most sets: {mostSets}</Label>
      </Card>
      <Card style={{ marginTop: 16 }}>
        <CardHeader title="This week" />
        <Row style={{ alignItems: "baseline", gap: 8, fontSize: 14, ...NUM }}>
          <span style={{ fontSize: 36, lineHeight: "40px", fontWeight: 700 }}>{week.count}</span>
          <span style={{ color: C.accent }}>workouts</span>
          <span style={{ marginLeft: "auto", color: C.muted }}>{countSets(week.sets)}</span>
        </Row>
        <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => {
            const done = week.done.includes(7 + i);
            return (
              <div key={d} style={{ height: 56, borderRadius: 12, paddingTop: 11, textAlign: "center", fontSize: 14, lineHeight: "18px", fontWeight: done ? 600 : 400, background: done ? C.accent : "none", color: done ? C.accentInk : C.muted }}>
                <div style={{ fontSize: 10, lineHeight: "15px", textDecoration: d === "Fri" ? "underline" : "none" }}>{d}</div>
                {7 + i}
              </div>
            );
          })}
        </div>
      </Card>
    </Page>
  );
}

// ---- beat 5: progress of one exercise

const CHART = { w: 318, h: 200, left: 62, bottom: 22 };

function Chart({ progress }) {
  const { w, h, left, bottom } = CHART;
  const innerW = w - left - 8;
  const innerH = h - bottom - 8;
  const values = bench.map((p) => p.value);
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const pad = (max - min) * 0.15;
  const y = (v) => 8 + innerH - ((v - min + pad) / (max - min + 2 * pad)) * innerH;
  const x = (at) => left + ((at - bench[0].at) / (bench.at(-1).at - bench[0].at)) * innerW;
  const line = bench.map((p, i) => `${i ? "L" : "M"}${x(p.at)},${y(p.value)}`).join(" ");
  // the dot sits on the line where the drawing has arrived
  const now = bench[0].at + (bench.at(-1).at - bench[0].at) * progress;
  const i = Math.max(1, bench.findIndex((p) => p.at >= now));
  const [a, b] = [bench[i - 1], bench[i]];
  const dot = y(a.value + ((now - a.at) / (b.at - a.at)) * (b.value - a.value));
  return (
    <svg width={w} height={h} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={C.accent} stopOpacity={0.18} /><stop offset="100%" stopColor={C.accent} stopOpacity={0} /></linearGradient>
        <clipPath id="drawn"><rect x={0} y={0} width={x(now)} height={h} /></clipPath>
      </defs>
      {[min, max].map((v) => (
        <g key={v}>
          <line x1={left} x2={w - 8} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
          <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill={C.muted} style={NUM}>{v} kg</text>
        </g>
      ))}
      <text x={left} y={h - 4} fontSize="10" fill={C.muted}>{bench[0].label}</text>
      <text x={w - 8} y={h - 4} textAnchor="end" fontSize="10" fill={C.muted}>{bench.at(-1).label}</text>
      <g clipPath="url(#drawn)">
        <path d={`${line} L${x(bench.at(-1).at)},${innerH + 8} L${left},${innerH + 8} Z`} fill="url(#area)" />
        <path d={line} fill="none" stroke={C.accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <circle cx={x(now)} cy={dot} r="4" fill={C.accent} stroke={C.card} strokeWidth="2" />
    </svg>
  );
}

const WEIGHTS = [["11 Dec 2026", 76.4], ["04 Dec 2026", 76.1], ["27 Nov 2026", 75.9], ["20 Nov 2026", 75.6], ["13 Nov 2026", 75.2]];

export function ProgressScreen({ f }) {
  return (
    <Page tab="Progress" scroll={glide(f, [4, 22], [48, 228])}>
      {/* end of the body weight card, above it in the app */}
      <Card style={{ height: 460, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Row style={{ height: 44, flexShrink: 0, marginBottom: 16, borderRadius: 12, background: C.accent, color: C.accentInk, justifyContent: "center", gap: 8, fontSize: 14, fontWeight: 600 }}><Plus size={16} /> Add</Row>
        {WEIGHTS.map(([day, kg], i) => (
          <Row key={day} style={{ height: 45, flexShrink: 0, gap: 8, fontSize: 14, borderTop: i ? `1px solid ${C.line}` : "none", ...NUM }}>
            <span style={{ flex: 1, color: C.muted }}>{day}</span>{kg} kg<Square><Trash2 size={18} /></Square>
          </Row>
        ))}
      </Card>
      <Card style={{ marginTop: 16 }}>
        <CardHeader title="Exercise progress" />
        <Field style={{ justifyContent: "space-between", padding: "0 8px 0 16px" }}>Bench press <ChevronDown size={14} strokeWidth={3} /></Field>
        <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {[["Best", `${today} kg`], ["Sessions", bench.length]].map(([label, value]) => (
            <div key={label}><Label>{label}</Label><div style={{ marginTop: 4, fontSize: 20, lineHeight: "28px", fontWeight: 600, ...NUM }}>{value}</div></div>
          ))}
        </div>
        <Label style={{ margin: "20px 0 8px" }}>Heaviest set per session</Label>
        <Chart progress={glide(f, [22, 68], [0, 1])} />
      </Card>
    </Page>
  );
}
