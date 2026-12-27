// photos and videos of workouts and exercises, as many as fit on the phone
import { db } from "./db";
import { pictureFromFile, thumbOf } from "./images";
import { blobFromDataUrl } from "./upgrade";

const PIECE = 4 * 1024 * 1024;

const read = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("This file could not be read"));
    reader.readAsArrayBuffer(blob);
  });

// copies a file into the database piece by piece, it belongs to nothing until a workout or exercise is saved with it
export async function storeMedia(row, file) {
  const id = await db.put("media", { ...row, owner: "", size: file.size });
  try {
    for (let n = 0; n * PIECE < file.size; n++) {
      await db.put("parts", { media_id: id, n, blob: new Blob([await read(file.slice(n * PIECE, (n + 1) * PIECE))]) });
    }
  } catch (err) {
    await db.removeMedia(id).catch(() => {});
    throw err?.name === "QuotaExceededError" ? new Error("There is not enough free space on this phone") : err;
  }
  return id;
}

export async function loadMedia({ id, type }) {
  const parts = await db.parts(id);
  if (!parts.length) throw new Error("This file could not be found");
  return new Blob(parts.map((p) => p.blob), { type });
}

// the first moment of a video as a picture, null when this phone cannot play it
async function videoThumb(row) {
  const url = URL.createObjectURL(await loadMedia(row));
  const video = document.createElement("video");
  try {
    return await new Promise((resolve) => {
      const stop = setTimeout(() => resolve(null), 6000);
      const done = (thumb) => {
        clearTimeout(stop);
        resolve(thumb);
      };
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.onerror = () => done(null);
      video.onloadeddata = () => (video.currentTime = Math.min(0.1, (video.duration || 1) / 2));
      video.onseeked = () => {
        try {
          done(video.videoWidth ? thumbOf(video, video.videoWidth, video.videoHeight) : null);
        } catch {
          done(null);
        }
      };
      video.src = url;
      video.load();
    });
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

const isVideo = (file) => file.type.startsWith("video/") || (!file.type && /\.(mp4|mov|m4v|webm|3gp|mkv)$/i.test(file.name));

export async function addMedia(file) {
  const created_at = new Date().toISOString();
  if (!isVideo(file)) {
    const { blob, thumb } = await pictureFromFile(file);
    const row = { kind: "image", type: "image/jpeg", thumb, created_at };
    return { ...row, owner: "", id: await storeMedia(row, blob) };
  }
  const row = { kind: "video", type: file.type || "video/mp4", thumb: null, created_at };
  const saved = { ...row, owner: "", size: file.size, id: await storeMedia(row, file) };
  saved.thumb = await videoThumb(saved).catch(() => null);
  if (saved.thumb) await db.put("media", saved);
  return saved;
}

export const mediaOf = db.mediaOf;
export const mediaByIds = async (ids) => (await Promise.all(ids.map((id) => db.get("media", id)))).filter(Boolean);
export const dropUnsaved = (ids = []) => db.removeUnsaved((row) => ids.includes(row.id));

const drafts = () =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith("peaklift.draft"))
    .flatMap((key) => {
      try {
        return [[key, JSON.parse(localStorage.getItem(key))]];
      } catch {
        return [];
      }
    });

// at the start: files chosen in a form that was closed are removed, unless an unfinished workout still needs them
export async function cleanMedia() {
  const needed = drafts().flatMap(([, draft]) => draft?.media ?? []);
  await db.removeUnsaved((row) => !needed.includes(row.id));
  // older versions kept the picture of an unfinished workout inside the draft
  for (const [key, { image, ...draft }] of drafts().filter(([, draft]) => draft?.image)) {
    const { id } = await addMedia(blobFromDataUrl(image));
    localStorage.setItem(key, JSON.stringify({ ...draft, media: [id] }));
  }
}
