// ready made exercises, they join your own list only when you add or use one
// one line per exercise in the files of the library folder:
// name | main muscles | helpers | level, s = seconds, w = weights, then @ and the suggested amount | steps | common mistake | easier | harder
import cardio from "./library/cardio.js";
import conditioning from "./library/conditioning.js";
import core from "./library/core.js";
import legs from "./library/legs.js";
import lower from "./library/lower.js";
import pull from "./library/pull.js";
import push from "./library/push.js";
import skills from "./library/skills.js";
import upper from "./library/upper.js";
import { areaOf, groupOf } from "./muscles.js";

const CODES = {
  fd: "front-delts", sd: "side-delts", rd: "rear-delts", rc: "rotator-cuff", tr: "traps", lt: "lower-traps", nk: "neck",
  uc: "upper-chest", ch: "chest", se: "serratus", bi: "biceps", tc: "triceps", ff: "inner-forearms", fe: "outer-forearms",
  la: "lats", ub: "upper-back", lb: "lower-back", ab: "abs", lo: "lower-abs", ob: "obliques", hf: "hip-flexors",
  gl: "glutes", sg: "side-glutes", qu: "quads", ha: "hamstrings", ad: "adductors", ci: "inner-calves", co: "outer-calves", so: "lower-calves", ti: "tibialis",
};

const LEVELS = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };

// category, default type (b = bodyweight, w = weights, c = cardio), exercises
const CATEGORIES = [
  ["Calisthenics push", "b", push],
  ["Calisthenics pull", "b", pull],
  ["Calisthenics skills", "b", skills],
  ["Calisthenics legs", "b", legs],
  ["Core", "b", core],
  ["Cardio", "c", cardio],
  ["Conditioning", "b", conditioning],
  ["Gym upper body", "w", upper],
  ["Gym lower body", "w", lower],
];

const muscles = (codes) => codes.split(" ").filter(Boolean).map((code) => CODES[code]);
const link = (name) => (name === "-" ? null : name);

export const LIBRARY = CATEGORIES.flatMap(([category, type, lines]) =>
  lines.trim().split("\n").map((line) => {
    const [name, main, helpers, info, steps, mistake, easier, harder] = line.split("|");
    const [flags, amount] = info.split("@");
    return {
      name,
      category,
      muscles: muscles(main),
      helpers: muscles(helpers),
      tracking: type === "c" ? "cardio" : flags.includes("s") ? "seconds" : "reps",
      bodyweight: type === "b" && !flags.includes("w"),
      guide: {
        level: LEVELS[flags[0]],
        amount: amount ?? "20–30 min",
        steps: steps.split(";").map((s) => s.trim()),
        mistake,
        easier: link(easier),
        harder: link(harder),
      },
    };
  }),
);

const key = (name) => String(name ?? "").trim().toLowerCase();
const BY_NAME = new Map(LIBRARY.map((e) => [key(e.name), e]));

export const fromLibrary = (name) => BY_NAME.get(key(name));

// the simple categories of the filters; an exercise is in every area where it has a main muscle
export const AREAS = ["Upper body", "Arms", "Core", "Lower body", "Cardio", "Skills"];
const EXTRA_AREA = { Conditioning: "Cardio", "Calisthenics skills": "Skills" };

export function inArea(exercise, area) {
  if (!area) return true;
  // running is cardio, not a leg exercise
  if (exercise.tracking === "cardio") return area === "Cardio";
  const category = exercise.category ?? fromLibrary(exercise.library_name)?.category;
  return EXTRA_AREA[category] === area || exercise.muscles.some((id) => areaOf(id) === area);
}
// the same for one muscle group like "Chest"
export const inGroup = (exercise, group) => !group || (exercise.tracking !== "cardio" && exercise.muscles.some((id) => groupOf(id) === group));
// instructions exist only for built-in exercises, your own ones have a description
export const guideOf = (exercise) => exercise.guide ?? fromLibrary(exercise.library_name)?.guide ?? null;
