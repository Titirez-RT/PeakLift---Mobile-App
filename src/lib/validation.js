// input checks, same limits as the original server

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function string(data, key, label, { required = false, max = 255 } = {}) {
  const value = String(data[key] ?? "").trim();
  if (!value) {
    if (required) throw new ApiError(400, `${label} is required`);
    return null;
  }
  if (value.length > max) throw new ApiError(400, `${label} must have at most ${max} characters`);
  return value;
}

export function number(data, key, label, { required = false, min, max, integer = false } = {}) {
  const value = data[key];
  if (value === null || value === undefined || value === "") {
    if (required) throw new ApiError(400, `${label} is required`);
    return null;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) throw new ApiError(400, `${label} must be a number`);
  if (integer && !Number.isInteger(value)) throw new ApiError(400, `${label} must be a whole number`);
  if (value < min || value > max) throw new ApiError(400, `${label} must be between ${min} and ${max}`);
  return value;
}

export function timestamp(data, key, label) {
  const value = new Date(data[key] ?? Date.now());
  if (Number.isNaN(value.getTime())) throw new ApiError(400, `${label} is not a valid date`);
  return value.toISOString();
}

export function tracking(value) {
  if (!["reps", "seconds", "cardio"].includes(value)) throw new ApiError(400, "Choose reps, seconds or cardio");
  return value;
}

export function url(data, key, label) {
  const value = string(data, key, label, { max: 500 });
  if (value && !/^https?:\/\/[^\s/]+/i.test(value)) throw new ApiError(400, `${label} must start with http:// or https://`);
  return value;
}
