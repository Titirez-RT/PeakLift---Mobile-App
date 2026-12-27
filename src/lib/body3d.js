// draws the 3D body: drag sideways to turn, pinch to zoom, tap a muscle
// body.bin: header length, JSON list of areas, then the points, normals, shadows and triangles of every area
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, Vector2, WebGLRenderer,
} from "three";
import bodyUrl from "../assets/body.bin?url";

const MIDDLE = 0.9; // half the height of the body
const FAR = 4.2;
const NEAR = 2.1; // the arms still fit
const SEEN = 2 * Math.tan((13 * Math.PI) / 180); // visible height at distance 1
const TAP = 8; // px a finger may move and still count as a tap

let file;
const loadBody = () => {
  file ??= fetch(bodyUrl).then((r) => {
    if (!r.ok) throw new Error("The 3D body could not be loaded");
    return r.arrayBuffer();
  });
  file.catch(() => (file = undefined));
  return file;
};

export async function createBody(box, { angle = 0, onTap, onTurn, onLost }) {
  const data = await loadBody();
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 20);
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(-1.8, 2.2, 1.4);
  const rim = new DirectionalLight(0xffffff, 0.7);
  rim.position.set(2, 0.5, 0.5);
  camera.add(key, rim);
  scene.add(camera, new HemisphereLight(0xffffff, 0x2a2f3a, 1.25));

  const headLength = new DataView(data).getUint32(0, true);
  const areas = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, headLength)));
  const start = 4 + headLength;
  const meshes = areas.map((a) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Int16Array(data, start + a.p, a.n * 3), 3, true));
    g.setAttribute("normal", new BufferAttribute(new Int8Array(data, start + a.m, a.n * 3), 3, true));
    g.setAttribute("color", new BufferAttribute(new Uint8Array(data, start + a.c, a.n * 3), 3, true));
    g.setIndex(new BufferAttribute(new Uint16Array(data, start + a.x, a.i), 1));
    const mesh = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    mesh.scale.setScalar(2);
    mesh.name = a.id;
    scene.add(mesh);
    return mesh;
  });

  let distance = FAR;
  let height = MIDDLE;
  let goal = null;
  let frame = 0;
  const place = () => {
    // zoomed in, the view may move up and down, but never off the body
    const room = MIDDLE * (1 - (distance - NEAR) / (FAR - NEAR));
    height = Math.min(MIDDLE + room, Math.max(MIDDLE - room, height));
    camera.position.set(Math.sin(angle) * distance, height, Math.cos(angle) * distance);
    camera.lookAt(0, height, 0);
    canvas.style.touchAction = distance < FAR - 0.05 ? "none" : "pan-y";
  };
  // draws only when something changed
  const draw = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      if (goal !== null) {
        const left = Math.atan2(Math.sin(goal.angle - angle), Math.cos(goal.angle - angle));
        const zoom = FAR - distance;
        if (Math.abs(left) < 0.01 && (!goal.whole || zoom < 0.01)) {
          angle = goal.angle;
          if (goal.whole) distance = FAR;
          goal = null;
        } else {
          angle += left * 0.18;
          if (goal.whole) distance += zoom * 0.18;
          draw();
        }
      }
      place();
      renderer.render(scene, camera);
    });
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const watcher = new ResizeObserver(resize);

  const ray = new Raycaster();
  const areaAt = (x, y) => {
    const r = canvas.getBoundingClientRect();
    place();
    camera.updateMatrixWorld();
    ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera);
    return ray.intersectObjects(meshes, false)[0]?.object.name;
  };

  const fingers = new Map();
  let first = null;
  const gap = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const down = (e) => {
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    goal = null;
    first = fingers.size === 1 ? { x: e.clientX, y: e.clientY } : null;
  };
  const move = (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const before = fingers.size === 2 ? gap() : 0;
    const now = { x: e.clientX, y: e.clientY };
    fingers.set(e.pointerId, now);
    if (fingers.size === 2) {
      const was = distance;
      distance = Math.min(FAR, Math.max(NEAR, (distance * before) / Math.max(1, gap())));
      // zooms towards the fingers
      const r = canvas.getBoundingClientRect();
      const [a, b] = [...fingers.values()];
      height += (0.5 - ((a.y + b.y) / 2 - r.top) / r.height) * SEEN * (was - distance);
    } else if (fingers.size === 1) {
      if (first && Math.hypot(now.x - first.x, now.y - first.y) <= TAP) return;
      first = null;
      angle -= (now.x - last.x) * 0.011;
      height += ((now.y - last.y) * distance * SEEN) / canvas.clientHeight;
      onTurn?.(angle);
    }
    draw();
  };
  const up = (e) => {
    fingers.delete(e.pointerId);
    if (first && e.type === "pointerup") {
      const id = areaAt(e.clientX, e.clientY);
      if (id && id !== "body") onTap?.(id);
    }
    first = null;
  };
  // keeps the page still while two fingers zoom
  const pinch = (e) => e.touches.length > 1 && e.cancelable && e.preventDefault();
  const lost = (e) => {
    e.preventDefault();
    onLost?.();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("touchmove", pinch, { passive: false });
  canvas.addEventListener("webglcontextlost", lost);
  box.append(canvas);
  watcher.observe(box);
  resize();

  return {
    areaAt,
    // active: the tapped muscle gets the full color, the others step back
    paint(levels, active) {
      const accent = new Color(getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim() || "#00e5ff");
      const plain = new Color("#c3c8d0");
      // a pale accent would not stand out on the light body
      if (Math.hypot(accent.r - plain.r, accent.g - plain.g, accent.b - plain.b) < 0.45) plain.set("#5b616c");
      for (const mesh of meshes) {
        const level = Math.min(1, levels?.[mesh.name] ?? 0);
        const lit = level > 0 ? 0.35 + 0.65 * level : 0;
        mesh.material.color.copy(plain).lerp(accent, mesh.name === active ? 1 : active ? lit * 0.4 : lit);
      }
      draw();
    },
    turnTo(to, whole = false) {
      goal = { angle: to, whole };
      onTurn?.(to);
      draw();
    },
    destroy() {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
