import { BatteryFull, Wifi } from "lucide-react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { gain } from "./data.js";
import { cameraAt, CLOSE, DRAG, HOME_TAPS, HomeScreen, LOG_TAPS, LogScreen, PINCH, PLAN_TAPS, PlanScreen, ProgressScreen } from "./screens.jsx";
import { FAR } from "./Body3D.jsx";
import { C, FONT } from "./theme.js";
import { glide, move, T } from "./timeline.js";
import { NUM, Row } from "./ui.jsx";

const K = 1.75; // app pixels to video pixels
const W = 390;
const H = 844;
const BEZEL = 10;
const TOP = 226; // the phone starts below the caption
const PAN = -(TOP + (H + 2 * BEZEL) * K - 1306); // shows the lower half of the phone

// [frame, x, y] in app pixels
const TAPS = [
  [T.plan + PLAN_TAPS.chest, 284, 474],
  [T.plan + PLAN_TAPS.bench, 170, 334],
  [T.plan + PLAN_TAPS.more, 336, 570],
  ...LOG_TAPS.map((t, i) => [T.log + t, 262, 350 + i * 52]),
  [T.muscles + HOME_TAPS.chest, 128, 275],
  [T.muscles + HOME_TAPS.view3d, 217, 538],
  [T.muscles + HOME_TAPS.lats, 172, 296],
  [T.muscles + HOME_TAPS.front, 191, 538],
  [T.muscles + HOME_TAPS.progress, 273, 798],
];

function Tap({ frame, at, x, y }) {
  const f = frame - at;
  if (f < -9 || f > 14) return null;
  const size = 34;
  const ripple = move(f, [0, 14], [0, 1]);
  const dot = { position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: 99 };
  return (
    <>
      <div style={{ ...dot, background: "rgba(255,255,255,0.38)", border: "1.5px solid rgba(255,255,255,0.85)", boxSizing: "border-box", opacity: move(f, [-7, -3], [0, 1]) * (1 - move(f, [2, 6], [0, 1])), transform: `scale(${move(f, [-9, -3], [1.35, 1]) - 0.22 * (move(f, [-3, 0], [0, 1]) - move(f, [1, 5], [0, 1]))})` }} />
      {f >= 0 && <div style={{ ...dot, border: "2px solid #fff", boxSizing: "border-box", opacity: 0.7 * (1 - ripple), transform: `scale(${1 + ripple * 1.1})` }} />}
    </>
  );
}

// fingers that stay on the screen: one turns the body, two zoom in; the distances follow the app's own gestures
function Fingers({ f }) {
  const camera = cameraAt(f);
  const shown = ([from, to]) => move(f, [from - 6, from], [0, 1]) * (1 - move(f, [to, to + 6], [0, 1]));
  const half = 26 * (FAR / Math.max(CLOSE, camera.distance));
  const dots = [
    [338 - Math.min(Math.PI, camera.angle) / 0.011, 400, shown(DRAG)],
    [195 + half, 296 - half, shown(PINCH)],
    [195 - half, 296 + half, shown(PINCH)],
  ];
  return dots.map(([x, y, opacity], i) => opacity > 0 && (
    <div key={i} style={{ position: "absolute", left: x - 17, top: y - 17, width: 34, height: 34, borderRadius: 99, boxSizing: "border-box", background: "rgba(255,255,255,0.38)", border: "1.5px solid rgba(255,255,255,0.85)", opacity }} />
  ));
}

const SCREENS = [
  [T.plan, T.log, PlanScreen],
  [T.log, T.muscles, LogScreen],
  [T.muscles, T.progress, HomeScreen],
  [T.progress, T.end + 20, ProgressScreen],
];

// down to the tab bar, just before the tap on Progress
const LOOK_DOWN = [T.progress - 38, T.progress - 20];
// the camera moves only together with something on the screen: still frames are easier to read and keep the gif small
const ZOOMS = [
  [T.plan + 68, T.plan + 84, 0.04],
  [T.log, T.log + 12, -0.04],
  [T.muscles + 44, T.muscles + 58, 0.04],
  [...LOOK_DOWN, -0.04],
  [T.progress + 22, T.progress + 68, 0.03],
];

function Phone({ frame }) {
  const enter = move(frame, [T.plan - 16, T.plan + 10], [1400, 0]);
  const leave = glide(frame, [T.end - 4, T.end + 14], [0, 1500]);
  const pan = glide(frame, LOOK_DOWN, [0, PAN]);
  const zoom = ZOOMS.reduce((z, [from, to, change]) => z + glide(frame, [from, to], [0, change]), 1);
  return (
    <div style={{ position: "absolute", left: (1080 - (W + 2 * BEZEL) * K) / 2, top: TOP, transformOrigin: "0 0", transform: `translateY(${enter + leave + pan}px)` }}>
      <div style={{ transformOrigin: `${((W + 2 * BEZEL) * K) / 2}px ${(pan / PAN) * (H + 2 * BEZEL) * K}px`, transform: `scale(${zoom})` }}>
        <div style={{ transformOrigin: "0 0", transform: `scale(${K})`, width: W + 2 * BEZEL, height: H + 2 * BEZEL, boxSizing: "border-box", padding: BEZEL, borderRadius: 54, background: "#05070b", boxShadow: "inset 0 0 0 1.5px #3a4354, inset 0 0 0 4px #161b26" }}>
          <div style={{ position: "relative", width: W, height: H, borderRadius: 44, overflow: "hidden", background: C.bg }}>
            {SCREENS.map(([from, to, Screen], i) => {
              if (frame < from - 20 || frame >= to + 12) return null;
              const x = i ? move(frame, [from, from + 12], [W, 0]) : 0;
              if (x === W) return null;
              // the screen below moves a little to the side while the next one covers it
              const under = i < SCREENS.length - 1 ? move(frame, [to, to + 12], [0, -90]) : 0;
              return (
                <div key={from} style={{ position: "absolute", inset: 0, transform: `translateX(${x + under}px)` }}>
                  <Screen f={frame - from} />
                </div>
              );
            })}
            <Row style={{ position: "absolute", left: 28, right: 24, top: 0, height: 36, gap: 6, fontSize: 13, fontWeight: 600 }}>
              <span style={{ marginRight: "auto" }}>19:05</span><Wifi size={14} /><BatteryFull size={18} />
            </Row>
            <div style={{ position: "absolute", left: W / 2 - 7, top: 11, width: 14, height: 14, borderRadius: 99, background: "#000" }} />
            <div style={{ position: "absolute", left: W / 2 - 55, bottom: 7, width: 110, height: 4, borderRadius: 9, background: "rgba(255,255,255,0.5)" }} />
            <Fingers f={frame - T.muscles} />
            {TAPS.map(([at, x, y]) => <Tap key={at} frame={frame} at={at} x={x} y={y} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

const RESULT = T.progress + 64;
const CAPTIONS = [
  [T.plan, T.log, "Plan by muscle group"],
  [T.log, T.muscles, "Beat your last session"],
  [T.muscles, T.spin, "See every muscle trained"],
  [T.spin, T.progress, "Explore it in 3D"],
  [T.progress, RESULT, "Watch your strength climb"],
  [RESULT, T.end, `+${gain} kg in 12 weeks`, C.accent],
];

const Captions = ({ frame }) =>
  CAPTIONS.map(([from, to, text, color = C.ink]) => {
    if (frame < from - 2 || frame > to + 6) return null;
    const show = move(frame, [from + 2, from + 12], [0, 1]);
    const hide = move(frame, [to - 5, to + 2], [0, 1]);
    return (
      <div key={text} style={{ position: "absolute", left: 0, right: 0, top: 78, textAlign: "center", fontSize: 76, lineHeight: "92px", fontWeight: 750, letterSpacing: "-0.035em", color, opacity: show * (1 - hide), transform: `translateY(${(1 - show) * 28 - hide * 20}px)`, ...NUM }}>
        {text}
      </div>
    );
  });

// the first frame is already complete: it is what a paused video or a loading gif shows
function Hook({ frame }) {
  const out = move(frame, [T.plan - 12, T.plan - 2], [0, 1]);
  const answer = move(frame, [32, 46], [0, 1]);
  if (out === 1) return null;
  return (
    <AbsoluteFill style={{ padding: "0 90px", justifyContent: "center", opacity: 1 - out, transform: `translateY(${-out * 90}px)` }}>
      <div style={{ fontSize: 142, lineHeight: 1.04, fontWeight: 800, letterSpacing: "-0.045em" }}>What did you lift last time?</div>
      <div style={{ marginTop: 52, fontSize: 80, lineHeight: 1.1, fontWeight: 700, letterSpacing: "-0.035em", color: C.accent, opacity: answer, transform: `translateY(${(1 - answer) * 36}px)` }}>PeakLift remembers.</div>
    </AbsoluteFill>
  );
}

function EndCard({ frame }) {
  const f = frame - T.end - 6;
  if (f < 0) return null;
  const rise = (from) => ({ opacity: move(f, [from, from + 12], [0, 1]), transform: `translateY(${move(f, [from, from + 14], [30, 0])}px)` });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      {/* public/favicon.svg */}
      <svg viewBox="0 0 32 32" width={240} height={240} style={{ opacity: move(f, [0, 8], [0, 1]), transform: `scale(${move(f, [0, 16], [0.85, 1])})` }}>
        <rect width="32" height="32" rx="8" fill="#151922" />
        <path d="M6 22l7-10 5 6 3-4 5 8" fill="none" stroke={C.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1 2" strokeDashoffset={glide(f, [4, 24], [1, 0])} />
      </svg>
      <div style={{ marginTop: 48, fontSize: 148, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.045em", ...rise(12) }}>PeakLift</div>
      <div style={{ marginTop: 20, fontSize: 60, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.025em", ...rise(18) }}>Offline workout tracker</div>
      <div style={{ marginTop: 24, fontSize: 42, lineHeight: 1.3, color: C.muted, ...rise(24) }}>No server. No accounts. No internet.</div>
    </AbsoluteFill>
  );
}

export function Demo() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg, color: C.ink, fontFamily: FONT, overflow: "hidden" }}>
      <Hook frame={frame} />
      {frame > T.plan - 18 && frame < T.end + 16 && (
        <>
          <Phone frame={frame} />
          {/* keeps the phone from showing behind the caption */}
          {frame > T.plan + 4 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 220, background: `linear-gradient(${C.bg} 88%, transparent)` }} />}
          <Captions frame={frame} />
        </>
      )}
      <EndCard frame={frame} />
    </AbsoluteFill>
  );
}
