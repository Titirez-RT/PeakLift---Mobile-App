import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { cleanMedia } from "./lib/media";
import { setupBackButton } from "./lib/native";
import { startSafety } from "./lib/safety";
import "./index.css";

setupBackButton();
// asks the system not to clear the local database when storage runs low
navigator.storage?.persist?.().catch(() => {});

const recovered = await startSafety().catch((err) => {
  console.error(err);
  return false;
});
cleanMedia().catch(() => {});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App recovered={recovered} />
  </StrictMode>,
);
