// the fixed list of muscles, every one is a shape on the body drawing

export const MUSCLE_GROUPS = [
  { name: "Shoulders and neck", area: "Upper body", muscles: [["front-delts", "Front delts"], ["side-delts", "Side delts"], ["rear-delts", "Rear delts"], ["rotator-cuff", "Rotator cuff"], ["traps", "Upper traps"], ["lower-traps", "Lower traps"], ["neck", "Neck"]] },
  { name: "Chest", area: "Upper body", muscles: [["upper-chest", "Upper chest"], ["chest", "Chest"], ["serratus", "Serratus"]] },
  { name: "Arms", area: "Arms", muscles: [["biceps", "Biceps"], ["triceps", "Triceps"], ["inner-forearms", "Inner forearms"], ["outer-forearms", "Outer forearms"]] },
  { name: "Back", area: "Upper body", muscles: [["lats", "Lats"], ["upper-back", "Upper back"], ["lower-back", "Lower back"]] },
  { name: "Core", area: "Core", muscles: [["abs", "Abs"], ["lower-abs", "Lower abs"], ["obliques", "Obliques"], ["hip-flexors", "Hip flexors"]] },
  {
    name: "Legs",
    area: "Lower body",
    muscles: [["glutes", "Glutes"], ["side-glutes", "Side glutes"], ["quads", "Quads"], ["hamstrings", "Hamstrings"], ["adductors", "Inner thighs"], ["inner-calves", "Inner calves"], ["outer-calves", "Outer calves"], ["lower-calves", "Lower calves"], ["tibialis", "Shins"]],
  },
];

const AREA_OF = new Map(MUSCLE_GROUPS.flatMap((g) => g.muscles.map(([id]) => [id, g.area])));
export const areaOf = (id) => AREA_OF.get(id);
export const groupOf = (id) => MUSCLE_GROUPS.find((g) => g.muscles.some(([m]) => m === id))?.name;

const NAMES = new Map(MUSCLE_GROUPS.flatMap((g) => g.muscles));

export const isMuscle = (id) => NAMES.has(id);
export const muscleName = (id) => NAMES.get(id) ?? id;
// always the same order, head to toe
export const sortMuscles = (ids) => [...NAMES.keys()].filter((id) => ids.includes(id));

// exercises from the first version had one typed muscle group
const OLD_GROUPS = {
  chest: ["chest"],
  back: ["lats", "upper-back"],
  legs: ["quads", "glutes", "hamstrings"],
  shoulders: ["front-delts", "side-delts", "rear-delts"],
  arms: ["biceps", "triceps"],
  core: ["abs", "lower-abs"],
};

export function musclesFromOldGroup(text) {
  const name = String(text ?? "").trim().toLowerCase();
  const exact = [...NAMES].find(([id, label]) => id === name || label.toLowerCase() === name);
  return OLD_GROUPS[name] ?? SPLIT[name] ?? (exact ? [exact[0]] : []);
}

// two areas were split into parts later
const SPLIT = { forearms: ["inner-forearms", "outer-forearms"], calves: ["inner-calves", "outer-calves"] };
export const currentMuscles = (ids) => sortMuscles(ids.flatMap((id) => SPLIT[id] ?? [id]));

// helpers do part of the work: they are drawn dim, and one set counts for them as a part of a set
export const HELPER_SHARE = 0.25;

export const exerciseLevels = ({ muscles, helpers = [] }) => ({
  ...Object.fromEntries(helpers.map((id) => [id, 0.05])),
  ...Object.fromEntries(muscles.map((id) => [id, 1])),
});

// sets of every muscle, chosen: [{ exercise, sets }], an exercise that was deleted is undefined
export function countMuscles(chosen) {
  const counts = {};
  const add = (ids, role, sets) =>
    ids?.forEach((id) => {
      counts[id] ??= { main: 0, helper: 0 };
      counts[id][role] += sets;
    });
  chosen.forEach(({ exercise, sets }) => {
    add(exercise?.muscles, "main", sets);
    add(exercise?.helpers, "helper", sets);
  });
  return counts;
}

// counts: { muscle id: { main, helper } } in sets
export function workLevels(counts) {
  const score = ({ main, helper }) => main + helper * HELPER_SHARE;
  const most = Math.max(1, ...Object.values(counts).map(score));
  return Object.fromEntries(Object.entries(counts).map(([id, c]) => [id, score(c) / most]));
}
