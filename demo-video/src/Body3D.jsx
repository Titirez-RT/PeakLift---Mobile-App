// the app's 3D body (src/lib/body3d.js): same model, lights, camera and colors, but drawn from the video frame instead of touches
import { useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, WebGLRenderer,
} from "three";
import { C } from "./theme.js";

export const MIDDLE = 0.9;
export const FAR = 4.2;
export const BOX = { w: 318, h: 312 };
const SHARP = 2; // drawn larger, the phone is scaled up in the video

// src/assets of the app is the public folder of this project, see render.mjs
let file;
const load = () => (file ??= fetch(staticFile("body.bin")).then((r) => r.arrayBuffer()));

function build(canvas, data) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SHARP);
  renderer.setSize(BOX.w, BOX.h);
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, BOX.w / BOX.h, 0.1, 20);
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(-1.8, 2.2, 1.4);
  const rim = new DirectionalLight(0xffffff, 0.7);
  rim.position.set(2, 0.5, 0.5);
  camera.add(key, rim);
  scene.add(camera, new HemisphereLight(0xffffff, 0x2a2f3a, 1.25));

  const headLength = new DataView(data).getUint32(0, true);
  const start = 4 + headLength;
  const meshes = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, headLength))).map((a) => {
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

  return {
    draw({ levels, active, angle, distance, height }) {
      const accent = new Color(C.accent);
      const plain = new Color("#c3c8d0");
      for (const mesh of meshes) {
        const level = Math.min(1, levels[mesh.name] ?? 0);
        const lit = level > 0 ? 0.35 + 0.65 * level : 0;
        mesh.material.color.copy(plain).lerp(accent, mesh.name === active ? 1 : active ? lit * 0.4 : lit);
      }
      camera.position.set(Math.sin(angle) * distance, height, Math.cos(angle) * distance);
      camera.lookAt(0, height, 0);
      renderer.render(scene, camera);
    },
    destroy() {
      meshes.forEach((m) => (m.geometry.dispose(), m.material.dispose()));
      renderer.dispose();
    },
  };
}

export function Body3D(view) {
  const canvas = useRef(null);
  const [body, setBody] = useState(null);
  const [handle] = useState(() => delayRender("Loading the 3D body"));

  useLayoutEffect(() => {
    let made;
    let gone = false;
    load().then((data) => {
      if (!gone) setBody((made = build(canvas.current, data)));
    });
    return () => {
      gone = true;
      made?.destroy();
      continueRender(handle);
    };
  }, [handle]);

  useLayoutEffect(() => {
    if (!body) return;
    body.draw(view);
    continueRender(handle);
  });

  return <canvas ref={canvas} style={{ display: "block", width: BOX.w, height: BOX.h }} />;
}
