// Sample training log shown in the video. The body map, set counts and chart are all calculated from it
// with the app's own code, so the numbers on the different screens agree with each other.
// "Today" in the video is Friday 11 December 2026.
export const NOW = new Date(2026, 11, 11, 18, 0);
export const BENCH = "Bench press";

const DAYS = {
  push: { title: "Push day", lifts: [[BENCH, 8], ["Overhead press", 8], ["Lateral raise", 15], ["Triceps pushdown", 12]] },
  pull: { title: "Pull day", lifts: [["Lat pulldown", 10], ["Barbell row", 8], ["Barbell curl", 10]] },
  legs: { title: "Leg day", lifts: [["Back squat", 6], ["Romanian deadlift", 8], ["Lying leg curl", 12]] },
};
const START = { "Overhead press": 35, "Lateral raise": 8, "Triceps pushdown": 25, "Lat pulldown": 50, "Barbell row": 50, "Barbell curl": 25, "Back squat": 80, "Romanian deadlift": 70, "Lying leg curl": 35 };
// one value per push day, oldest first; the last one is what gets logged in the video
const BENCH_KG = [60, 60, 62.5, 62.5, 65, 62.5, 65, 67.5, 67.5, 70, 70, 67.5, 72.5, 72.5, 75, 72.5, 75, 77.5, 75, 77.5, 77.5, 80, 80, 82.5];
const WEEK = { 0: "push", 1: "pull", 3: "legs", 4: "push" }; // days after monday

export const WORKOUTS = [];
let bench = 0;
for (let week = 0; week < 12; week += 1) {
  for (const [offset, type] of Object.entries(WEEK)) {
    const at = new Date(2026, 8, 21 + week * 7 + Number(offset), 18, 0);
    const kg = type === "push" ? BENCH_KG[bench++] : 0;
    WORKOUTS.push({
      title: DAYS[type].title,
      at,
      exercises: DAYS[type].lifts.map(([name, reps]) => ({
        name,
        sets: Array.from({ length: name === BENCH ? 4 : 3 }, () => ({ reps, weight_kg: name === BENCH ? kg : START[name] + Math.floor(week / 3) * 2.5 })),
      })),
    });
  }
}
export const PLAN = DAYS.push.lifts.map(([name]) => ({ name, sets: name === BENCH ? 4 : 3 }));
