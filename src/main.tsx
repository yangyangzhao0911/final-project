import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { LocalBackend } from "./api/localBackend";
import { GameProvider } from "./state/GameContext";
import "./index.css";

// All data lives in this browser's localStorage — no servers, no API keys.
const backend = new LocalBackend();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameProvider backend={backend}>
      <App />
    </GameProvider>
  </StrictMode>,
);
