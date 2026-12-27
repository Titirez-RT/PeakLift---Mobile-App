// the few things that work differently on the phone than in a browser
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const isNative = Capacitor.isNativePlatform();

// open dialogs, the android back button closes the last one before it changes the page
const dialogs = [];

export function registerDialog(close) {
  dialogs.push(close);
  return () => dialogs.splice(dialogs.indexOf(close), 1);
}

export const isTopDialog = (close) => dialogs.at(-1) === close;
export const closeTopDialog = () => dialogs.at(-1)?.();

export function setupBackButton() {
  if (!isNative) return;
  App.addListener("backButton", ({ canGoBack }) => {
    if (dialogs.length) closeTopDialog();
    else if (canGoBack && !["", "#/"].includes(window.location.hash)) window.history.back();
    else App.minimizeApp();
  });
}

// a multiple of 3 bytes, so the base64 pieces can be joined
const PIECE = 3 * 1024 * 1024;
const FOLDER = "backups";

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

// browser: normal download, phone: share sheet (save to files, send to another app)
export async function saveFile(blob, filename) {
  if (isNative) {
    // written in pieces, a backup with videos can be bigger than the memory; the copy of the last time is removed
    const directory = Directory.Cache;
    const path = `${FOLDER}/${filename}`;
    await Filesystem.rmdir({ path: FOLDER, directory, recursive: true }).catch(() => {});
    const { uri } = await Filesystem.writeFile({ path, data: await toBase64(blob.slice(0, PIECE)), directory, recursive: true });
    for (let at = PIECE; at < blob.size; at += PIECE) {
      await Filesystem.appendFile({ path, data: await toBase64(blob.slice(at, at + PIECE)), directory });
    }
    try {
      await Share.share({ title: filename, files: [uri] });
    } catch (err) {
      if (!/cancel/i.test(err.message ?? "")) throw err;
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
