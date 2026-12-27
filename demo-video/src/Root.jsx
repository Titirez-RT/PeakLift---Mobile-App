import "@fontsource-variable/inter";
import { useEffect, useState } from "react";
import { Composition, continueRender, delayRender } from "remotion";
import { Demo } from "./Demo.jsx";
import { DURATION, FPS } from "./timeline.js";

function DemoWithFont() {
  const [handle] = useState(() => delayRender("Loading Inter"));
  useEffect(() => {
    Promise.all([400, 800].map((w) => document.fonts.load(`${w} 20px "Inter Variable"`))).then(() => continueRender(handle));
  }, [handle]);
  return <Demo />;
}

export const Root = () => <Composition id="demo" component={DemoWithFont} width={1080} height={1350} fps={FPS} durationInFrames={DURATION} />;
