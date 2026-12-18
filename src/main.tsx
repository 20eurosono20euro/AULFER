import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./styles.css";
import { App } from "./App";
import { applyThemeMode, storedThemeMode } from "./lib/theme";

// Tema risolto (auto dal dispositivo o scelta salvata) prima di montare React:
// evita il lampo chiaro e allinea subito barra di sistema e token CSS.
applyThemeMode(storedThemeMode());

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
