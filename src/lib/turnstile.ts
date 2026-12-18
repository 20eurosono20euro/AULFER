/**
 * Widget Cloudflare Turnstile per il modulo segnalazioni (anti-spam).
 *
 * Il widget compare solo se VITE_TURNSTILE_SITE_KEY e impostata al momento della
 * build (in produzione, dal dashboard Cloudflare o da .env.deploy); in locale,
 * senza site key, il modulo funziona come prima. La verifica vera e lato server:
 * il Worker chiama siteverify con TURNSTILE_SECRET_KEY e rifiuta i token mancanti
 * o non validi (vedi functions/_lib/core.ts). Il tema del widget e "auto":
 * segue chiaro/scuro del dispositivo.
 */

export const TURNSTILE_SITE_KEY: string = String(import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "").trim();

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileRenderOptions {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  theme?: "auto" | "light" | "dark";
  language?: string;
  appearance?: "always" | "execute" | "interaction-only";
}

export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

export function turnstileEnabled(): boolean {
  return TURNSTILE_SITE_KEY.length > 0;
}

/** Carica lo script di Turnstile una sola volta e restituisce l'API. */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (typeof window === "undefined" || typeof document === "undefined") return Promise.reject(new Error("turnstile-no-window"));
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;
  loading = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-fsm-turnstile="1"]');
    const script = existing ?? document.createElement("script");
    const onLoad = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error("turnstile-missing"));
    };
    if (existing) {
      if (window.turnstile) resolve(window.turnstile);
      else {
        existing.addEventListener("load", onLoad, { once: true });
        existing.addEventListener("error", () => reject(new Error("turnstile-load")), { once: true });
      }
      return;
    }
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.dataset.fsmTurnstile = "1";
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", () => {
      loading = null;
      reject(new Error("turnstile-load"));
    }, { once: true });
    document.head.appendChild(script);
  });
  return loading;
}
