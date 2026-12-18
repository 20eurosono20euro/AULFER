import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./styles.css";
import { App } from "./App";

registerSW({
  immediate: true,
  onOfflineReady() {
    window.dispatchEvent(new Event("fsm:offline-ready"));
  },
});

const container = document.getElementById("root");
if (!container) throw new Error("Elemento #root non trovato in index.html");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
