// all times in frames
import { Easing, interpolate } from "remotion";

export const FPS = 30;
export const DURATION = 900;

// start of every beat; "spin" is the 3D part of the home screen
export const T = { hook: 0, plan: 72, log: 190, muscles: 300, spin: 390, progress: 645, end: 790 };

export const ease = Easing.bezier(0.22, 1, 0.36, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);

// value going from a to b between two frames, constant outside of them
export const move = (frame, [from, to], [a, b], easing = ease) =>
  interpolate(frame, [from, to], [a, b], { easing, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
export const glide = (frame, range, values) => move(frame, range, values, inOut);
