// pictures are made smaller before they are stored

function load(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This picture could not be opened"));
    image.src = src;
  });
}

// the whole file is read first: a blob: address of a photo picked on android does not open
function open(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(load(reader.result));
    reader.onerror = () => reject(new Error("This picture could not be read"));
    reader.readAsDataURL(file);
  });
}

// draws a part of the picture (from x, y) at a new size
function draw(image, [x, y, fromWidth, fromHeight], width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, x, y, fromWidth, fromHeight, 0, 0, width, height);
  return canvas;
}

const dataUrl = (canvas, quality) => canvas.toDataURL("image/jpeg", quality);
const jpeg = (canvas, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("This picture could not be saved"))), "image/jpeg", quality),
  );

// a small square preview from the middle of a picture or video
const THUMB_SIDE = 320;
export function thumbOf(source, w, h) {
  const side = Math.min(w, h);
  return dataUrl(draw(source, [(w - side) / 2, (h - side) / 2, side, side], THUMB_SIDE, THUMB_SIDE), 0.7);
}

const MAX_SIDE = 1600;

export async function pictureFromFile(file) {
  const image = await open(file);
  const { naturalWidth: w, naturalHeight: h } = image;
  const ratio = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = draw(image, [0, 0, w, h], Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
  return { blob: await jpeg(canvas, 0.82), thumb: thumbOf(image, w, h) };
}

const AVATAR_SIDE = 320;

// the middle of the picture as a small square
export async function avatarFromFile(file) {
  const image = await open(file);
  const { naturalWidth: w, naturalHeight: h } = image;
  const side = Math.min(w, h);
  return dataUrl(draw(image, [(w - side) / 2, (h - side) / 2, side, side], AVATAR_SIDE, AVATAR_SIDE), 0.85);
}
