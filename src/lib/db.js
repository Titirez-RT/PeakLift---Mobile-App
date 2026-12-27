import { splitPictures, upgradeExercise, upgradeWorkout } from "./upgrade";

// local database (IndexedDB), everything the app knows is stored here on the device

const NAME = "peaklift";
const VERSION = 4;
const LISTS = ["exercises", "workouts", "weights"];
const STORES = ["meta", ...LISTS];
// photos and videos: "media" has one small row each, "parts" the file itself in pieces, so big videos never fill the memory
const MEDIA = ["media", "parts"];

let opening = null;

// called after every change of the profile, exercises, workouts or weights
let changed = () => {};
export const onChange = (listener) => (changed = listener);

function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    request.onupgradeneeded = ({ oldVersion }) => {
      const db = request.result;
      if (oldVersion < 1) {
        db.createObjectStore("meta", { keyPath: "key" });
        LISTS.forEach((name) => db.createObjectStore(name, { keyPath: "id", autoIncrement: true }));
      }
      if (oldVersion < 4) {
        db.createObjectStore("media", { keyPath: "id", autoIncrement: true }).createIndex("owner", "owner");
        db.createObjectStore("parts", { keyPath: ["media_id", "n"] });
      }
      if (oldVersion < 1) return;
      const tx = request.transaction;
      if (oldVersion < 3) {
        const workouts = tx.objectStore("workouts");
        workouts.getAll().onsuccess = (e) => e.target.result.forEach((item) => workouts.put(upgradeWorkout(item)));
      }
      // until version 3 a workout and an exercise could each have one picture, saved as text
      if (oldVersion < 4) {
        tx.objectStore("exercises").getAll().onsuccess = ({ target: { result: exercises } }) => {
          tx.objectStore("meta").getAll().onsuccess = ({ target: { result: meta } }) => {
            const old = splitPictures({ meta, exercises: oldVersion < 3 ? exercises.map(upgradeExercise) : exercises });
            old.exercises.forEach((item) => tx.objectStore("exercises").put(item));
            old.pictures.forEach(({ blob, ...row }) => {
              tx.objectStore("media").put({ ...row, size: blob.size }).onsuccess = (e) =>
                tx.objectStore("parts").put({ media_id: e.target.result, n: 0, blob });
            });
            meta.filter((m) => !old.meta.includes(m)).forEach((m) => tx.objectStore("meta").delete(m.key));
          };
        };
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opening = null;
      reject(request.error);
    };
  });
  return opening;
}

// resolves only after the transaction is committed, so a saved item is really on disk
async function run(stores, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let request;
    try {
      request = work(tx);
    } catch (err) {
      tx.abort();
      reject(err);
      return;
    }
    tx.oncomplete = () => {
      resolve(request?.result);
      if (mode === "readwrite" && [stores].flat().some((name) => STORES.includes(name))) changed();
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Saving was interrupted"));
  });
}

const partsOf = (id) => IDBKeyRange.bound([id, 0], [id, Infinity]);
const dropMedia = (tx, id) => {
  tx.objectStore("media").delete(id);
  tx.objectStore("parts").delete(partsOf(id));
};
// calls back with every row that belongs to an owner like "workout-5"; "" are files not saved with anything yet
const rowsOf = (tx, owner, use) => (tx.objectStore("media").index("owner").getAll(owner).onsuccess = (e) => use(e.target.result));
export const ownerOf = (store, id) => `${store.slice(0, -1)}-${id}`;

export const db = {
  all: (store) => run(store, "readonly", (tx) => tx.objectStore(store).getAll()),
  get: (store, id) => run(store, "readonly", (tx) => tx.objectStore(store).get(id)),
  // returns the id of the saved item
  put: (store, item) => run(store, "readwrite", (tx) => tx.objectStore(store).put(item)),
  remove: (store, id) => run(store, "readwrite", (tx) => void tx.objectStore(store).delete(id)),

  // saves a workout or exercise and which files belong to it, both or none; ids left out: the files stay as they are
  putWithMedia: (store, item, ids) =>
    run([store, ...MEDIA], "readwrite", (tx) => {
      const request = tx.objectStore(store).put(item);
      request.onsuccess = () => {
        if (!ids) return;
        const owner = ownerOf(store, request.result);
        rowsOf(tx, owner, (rows) => rows.filter((r) => !ids.includes(r.id)).forEach((r) => dropMedia(tx, r.id)));
        rowsOf(tx, "", (rows) => rows.filter((r) => ids.includes(r.id)).forEach((r) => tx.objectStore("media").put({ ...r, owner })));
      };
      return request;
    }),
  removeWithMedia: (store, id) =>
    run([store, ...MEDIA], "readwrite", (tx) => {
      tx.objectStore(store).delete(id);
      rowsOf(tx, ownerOf(store, id), (rows) => rows.forEach((r) => dropMedia(tx, r.id)));
    }),
  mediaOf: (owner) => run(["media"], "readonly", (tx) => tx.objectStore("media").index("owner").getAll(owner)),
  parts: (id) => run(["parts"], "readonly", (tx) => tx.objectStore("parts").getAll(partsOf(id))),
  removeMedia: (id) => run(MEDIA, "readwrite", (tx) => void dropMedia(tx, id)),
  // removes files that were chosen but never saved; which: gets a row, true removes it
  removeUnsaved: (which) => run(MEDIA, "readwrite", (tx) => void rowsOf(tx, "", (rows) => rows.filter(which).forEach((r) => dropMedia(tx, r.id)))),

  dumpMedia: () => db.all("media"),
  async dump() {
    return Object.fromEntries(await Promise.all(STORES.map(async (s) => [s, await db.all(s)])));
  },
  // one transaction: either the whole backup is restored or nothing changes
  // media: Map of id to owner, the files were already copied in and are waiting
  restore: (data, media) =>
    run([...STORES, ...MEDIA], "readwrite", (tx) => {
      STORES.forEach((name) => {
        const store = tx.objectStore(name);
        store.clear();
        data[name].forEach((item) => store.put(item));
      });
      tx.objectStore("media").getAll().onsuccess = (e) =>
        e.target.result.forEach((row) => {
          if (media.has(row.id)) tx.objectStore("media").put({ ...row, owner: media.get(row.id) });
          else dropMedia(tx, row.id);
        });
    }),
};
