// keeps the api calls of the original web app, but answers them from the local database instead of a server
import * as reports from "./reports";
import * as store from "./store";
import { ApiError } from "./validation";

const paging = (q) => ({ limit: Number(q.limit) || undefined, offset: Number(q.offset) || 0 });

const ROUTES = [
  ["GET", "/users/me", () => store.getProfile()],
  ["PUT", "/users/me", ({ body }) => store.saveProfile(body)],
  ["GET", "/users/me/weights", () => store.listWeights()],
  ["POST", "/users/me/weights", ({ body }) => store.addWeight(body)],
  ["DELETE", "/users/me/weights/:id", ({ id }) => store.deleteWeight(id)],
  ["GET", "/exercises", () => store.listExercises()],
  ["POST", "/exercises", ({ body }) => store.saveExercise(null, body)],
  ["PUT", "/exercises/:id", ({ id, body }) => store.saveExercise(id, body)],
  ["DELETE", "/exercises/:id", ({ id }) => store.deleteExercise(id)],
  ["GET", "/workouts", ({ q }) => store.listWorkouts(paging(q))],
  ["POST", "/workouts", ({ body }) => store.saveWorkout(null, body)],
  ["GET", "/workouts/planned", () => store.listWorkouts({ planned: true })],
  ["GET", "/workouts/all", () => store.listWorkouts({ planned: null })],
  ["GET", "/workouts/:id", ({ id }) => store.getWorkout(id)],
  ["PUT", "/workouts/:id", ({ id, body }) => store.saveWorkout(id, body)],
  ["DELETE", "/workouts/:id", ({ id }) => store.deleteWorkout(id)],
  ["GET", "/rest-days", () => store.listRestDays()],
  ["PUT", "/rest-days", ({ body }) => store.saveRestDay(body)],
  ["GET", "/reports/summary", () => reports.summary()],
  ["GET", "/reports/muscles", ({ q }) => reports.muscleActivity(q)],
  ["GET", "/reports/weight", ({ q }) => reports.weightHistory(q)],
  ["GET", "/reports/exercises/:id", ({ id, q }) => reports.exerciseProgress(id, q)],
].map(([method, path, handler]) => [method, new RegExp(`^${path.replace(":id", "(\\d+)")}$`), handler]);

async function request(method, path, body) {
  const [pathname, search] = path.split("?");
  for (const [routeMethod, pattern, handler] of ROUTES) {
    const match = routeMethod === method && pathname.match(pattern);
    if (match) return handler({ id: Number(match[1]), q: Object.fromEntries(new URLSearchParams(search)), body });
  }
  throw new ApiError(404, `Nothing found at ${pathname}`);
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  del: (path) => request("DELETE", path),
};

export function query(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") search.set(k, v);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}
