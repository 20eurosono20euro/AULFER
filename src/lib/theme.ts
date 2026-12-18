/**
 * Tema dell'interfaccia: chiaro o scuro.
 *
 * - "auto" (predefinito): segue l'impostazione del dispositivo
 *   (prefers-color-scheme); cambia in tempo reale se il sistema cambia.
 * - "light" / "dark": scelta esplicita dell'utente, conservata in localStorage.
 *
 * Il tema risolto viene scritto su <html data-theme="light|dark">: tutto il CSS
 * usa i token sotto :root[data-theme="dark"], quindi non serve duplicare regole.
 */

export type ThemeMode = "auto" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "fsm-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Colore della barra di sistema (theme-color) per ciascun tema. */
const META_COLOR: Record<ResolvedTheme, string> = {
  light: "#9a3b26",
  dark: "#161513",
};

function darkQuery(): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  return window.matchMedia(DARK_QUERY);
}

export function storedThemeMode(): ThemeMode {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark" || value === "auto") return value;
  } catch {
    /* localStorage non disponibile (modalita privata rigida): si usa auto */
  }
  return "auto";
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* nessuna persistenza: il tema resta valido per la sessione */
  }
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === "light" || mode === "dark") return mode;
  return darkQuery()?.matches ? "dark" : "light";
}

/** Applica il tema risolto a <html> e alla barra di sistema. Nessun flash: va chiamata anche prima di React. */
export function applyResolvedTheme(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = resolved;
  // Possono esserci due meta con media (chiaro/scuro) per il periodo precedente
  // al JS: appena il tema e risolto entrambi portano il colore effettivo.
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", META_COLOR[resolved]);
  });
}

/** Applica una modalita (auto/light/dark) e restituisce il tema risolto. */
export function applyThemeMode(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode);
  applyResolvedTheme(resolved);
  return resolved;
}

/**
 * Ascolta i cambi del tema di sistema. Ritorna la funzione di pulizia.
 * Usata solo quando la modalita e "auto".
 */
export function watchSystemTheme(onChange: (resolved: ResolvedTheme) => void): () => void {
  const query = darkQuery();
  if (!query) return () => undefined;
  const handler = () => onChange(query.matches ? "dark" : "light");
  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", handler);
    return () => query.removeEventListener("change", handler);
  }
  // Fallback per browser molto vecchi.
  query.addListener(handler);
  return () => query.removeListener(handler);
}
