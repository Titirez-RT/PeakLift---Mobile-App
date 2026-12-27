// a second copy of everything except photos and videos, in a normal file of the app:
// if the phone ever throws the database away, the next start fills it again from here
import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { db, onChange } from "./db";
import { importBackup } from "./store";

// written in turns, so one good copy is left when the app is closed in the middle of writing
const FILES = ["safety-a.json", "safety-b.json"];
const place = { directory: Directory.Data, encoding: Encoding.UTF8 };

let next = 0;
let timer = null;
let writing = Promise.resolve();

async function write() {
  const data = await db.dump();
  // an empty database never replaces a good copy
  if (!data.meta.some((m) => m.key === "profile")) return;
  const text = JSON.stringify({ app: "peaklift", version: 4, exported_at: new Date().toISOString(), data });
  await Filesystem.writeFile({ ...place, path: FILES[next], data: text });
  next = 1 - next;
}

function saveSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    writing = writing.then(write).catch((err) => console.error("Safety copy failed", err));
  }, 400);
}

// newest first, a copy that cannot be read is left out
async function copies() {
  const found = await Promise.all(
    FILES.map(async (path, index) => {
      try {
        const { data: text } = await Filesystem.readFile({ ...place, path });
        return { index, text, at: JSON.parse(text).exported_at ?? "" };
      } catch {
        return null;
      }
    }),
  );
  return found.filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));
}

// call before anything is shown; true when the data had to be brought back
export async function startSafety() {
  if (!Capacitor.isNativePlatform()) return false;
  const saved = await copies();
  if (saved.length) next = 1 - saved[0].index;
  let recovered = false;
  const isEmpty = Object.values(await db.dump()).every((list) => !list.length);
  for (const { text } of isEmpty ? saved : []) {
    try {
      await importBackup(new Blob([text]));
      recovered = true;
      break;
    } catch (err) {
      console.error("Safety copy could not be used", err);
    }
  }
  onChange(saveSoon);
  saveSoon();
  return recovered;
}
